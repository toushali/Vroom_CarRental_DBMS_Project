import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { useStaffProfile } from "@/hooks/use-staff-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Wrench } from "lucide-react";

export const Route = createFileRoute("/maintenance/")({
  head: () => ({ meta: [{ title: "Maintenance — Vroom" }] }),
  component: () => <RequireRole need="staff"><Maintenance /></RequireRole>,
});

const fmtToday = () => new Date().toISOString().slice(0, 10);

function Maintenance() {
  const { staff } = useStaffProfile();
  const [rows, setRows] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [vehicle, setVehicle] = useState("");
  const [type, setType] = useState("Scheduled service");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      supabase.from("maintenance").select("*,vehicles(model,reg_no)").order("scheduled_date", { ascending: false }),
      supabase.from("vehicles").select("vehicle_id,model,reg_no").order("model"),
    ]).then(([m, v]) => { setRows(m.data ?? []); setVehicles(v.data ?? []); setLoading(false); });
  };
  useEffect(load, []);

  const schedule = async () => {
    if (!vehicle || !from || !to) return toast.error("Vehicle and both dates are required");
    if (new Date(to) < new Date(from)) return toast.error("End date must be after start date");
    setSaving(true);
    // 1) maintenance record (FR-7.1)
    const { error: mErr } = await supabase.from("maintenance").insert({
      vehicle_id: vehicle, staff_id: staff?.staff_id ?? null, type,
      status: "in_progress", scheduled_date: from, cost: cost ? Number(cost) : 0, notes: notes || null,
    });
    if (mErr) { setSaving(false); return toast.error(mErr.message); }
    // 2) availability block over the window (FR-7.2 / BR-2)
    await supabase.from("vehicle_availability").insert({ vehicle_id: vehicle, blocked_from: from, blocked_to: to, reason: `Maintenance: ${type}` });
    // 3) out of service (FR-7.3)
    await supabase.from("vehicles").update({ status: "under_maintenance" }).eq("vehicle_id", vehicle);
    setSaving(false);
    toast.success("Maintenance scheduled — vehicle out of service");
    setVehicle(""); setType("Scheduled service"); setFrom(""); setTo(""); setCost(""); setNotes(""); load();
  };

  const complete = async (m: any) => {
    // close job, restore vehicle, clear its maintenance blocks (FR-7.3)
    const { error } = await supabase.from("maintenance").update({ status: "completed", completed_date: fmtToday() }).eq("maintenance_id", m.maintenance_id);
    if (error) return toast.error(error.message);
    await supabase.from("vehicles").update({ status: "available" }).eq("vehicle_id", m.vehicle_id);
    await supabase.from("vehicle_availability").delete().eq("vehicle_id", m.vehicle_id).ilike("reason", "Maintenance%");
    toast.success("Maintenance completed — vehicle restored");
    load();
  };

  const open = rows.filter((m) => m.status !== "completed");
  const done = rows.filter((m) => m.status === "completed");

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/manage" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Fleet</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Maintenance</h1>
      <p className="text-sm text-muted-foreground mb-6">Scheduling a job blocks the vehicle for the window and takes it out of service until completion.</p>

      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-4">Schedule maintenance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label>Vehicle</Label>
            <Select value={vehicle} onValueChange={setVehicle}>
              <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
              <SelectContent>{vehicles.map((v) => <SelectItem key={v.vehicle_id} value={v.vehicle_id}>{v.model} ({v.reg_no})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Scheduled service">Scheduled service</SelectItem>
                <SelectItem value="Unscheduled repair">Unscheduled repair</SelectItem>
                <SelectItem value="Inspection">Inspection</SelectItem>
                <SelectItem value="Bodywork">Bodywork</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Estimated cost (₹)</Label><Input type="number" value={cost} onChange={(e)=>setCost(e.target.value)} /></div>
          <div><Label>From</Label><Input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={(e)=>setTo(e.target.value)} /></div>
          <div className="md:col-span-2"><Label>Notes</Label><Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} /></div>
        </div>
        <div className="mt-4 flex justify-end"><Button onClick={schedule} disabled={saving}><Wrench className="h-4 w-4 mr-1" />{saving ? "Scheduling..." : "Schedule"}</Button></div>
      </section>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
      ) : (
        <>
          <h2 className="font-semibold mb-3">Open jobs</h2>
          <div className="space-y-3 mb-8">
            {open.length === 0 && <p className="text-sm text-muted-foreground">No open maintenance.</p>}
            {open.map((m) => (
              <div key={m.maintenance_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4">
                <div>
                  <div className="font-medium">{m.vehicles?.model} <span className="text-muted-foreground text-sm">({m.vehicles?.reg_no})</span></div>
                  <div className="text-xs text-muted-foreground">{m.type} · since {m.scheduled_date} · ₹{Number(m.cost ?? 0).toFixed(2)}{m.notes ? ` · ${m.notes}` : ""}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 capitalize">{m.status?.replace(/_/g, " ")}</span>
                  <Button size="sm" onClick={() => complete(m)}>Complete</Button>
                </div>
              </div>
            ))}
          </div>

          {done.length > 0 && (
            <>
              <h2 className="font-semibold mb-3">Completed</h2>
              <div className="space-y-3">
                {done.map((m) => (
                  <div key={m.maintenance_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4 opacity-80">
                    <div>
                      <div className="font-medium">{m.vehicles?.model} <span className="text-muted-foreground text-sm">({m.vehicles?.reg_no})</span></div>
                      <div className="text-xs text-muted-foreground">{m.type} · {m.scheduled_date} → {m.completed_date} · ₹{Number(m.cost ?? 0).toFixed(2)}</div>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">completed</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
