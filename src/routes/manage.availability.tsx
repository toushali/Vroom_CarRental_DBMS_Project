import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";

export const Route = createFileRoute("/manage/availability")({
  head: () => ({ meta: [{ title: "Availability — Vroom Fleet" }] }),
  component: () => <RequireRole need="staff"><Availability /></RequireRole>,
});

function Availability() {
  const [rows, setRows] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [vehicle, setVehicle] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      supabase.from("vehicle_availability").select("*,vehicles(model,reg_no)").order("blocked_from", { ascending: false }),
      supabase.from("vehicles").select("vehicle_id,model,reg_no").order("model"),
    ]).then(([a, v]) => { setRows(a.data ?? []); setVehicles(v.data ?? []); setLoading(false); });
  };
  useEffect(load, []);

  const add = async () => {
    if (!vehicle || !from || !to) return toast.error("Vehicle and both dates are required");
    if (new Date(to) < new Date(from)) return toast.error("End date must be after start date");
    setSaving(true);
    const { error } = await supabase.from("vehicle_availability").insert({ vehicle_id: vehicle, blocked_from: from, blocked_to: to, reason: reason || null });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Block added");
    setVehicle(""); setFrom(""); setTo(""); setReason(""); load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("vehicle_availability").delete().eq("availability_id", id);
    if (error) return toast.error(error.message);
    toast.success("Block removed"); load();
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/manage" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Fleet</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Availability blocks</h1>
      <p className="text-sm text-muted-foreground mb-6">Blocked windows make a vehicle unavailable for reservation (maintenance, holds).</p>

      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-4">Add block</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label>Vehicle</Label>
            <Select value={vehicle} onValueChange={setVehicle}>
              <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
              <SelectContent>{vehicles.map((v) => <SelectItem key={v.vehicle_id} value={v.vehicle_id}>{v.model} ({v.reg_no})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>From</Label><Input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={(e)=>setTo(e.target.value)} /></div>
          <div className="md:col-span-2"><Label>Reason</Label><Input value={reason} onChange={(e)=>setReason(e.target.value)} placeholder="e.g. Scheduled service" /></div>
        </div>
        <div className="mt-4 flex justify-end"><Button onClick={add} disabled={saving}>{saving ? "Adding..." : "Add block"}</Button></div>
      </section>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
      ) : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No availability blocks.</p>}
          {rows.map((b) => (
            <div key={b.availability_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium">{b.vehicles?.model} <span className="text-muted-foreground text-sm">({b.vehicles?.reg_no})</span></div>
                <div className="text-xs text-muted-foreground">{b.blocked_from} → {b.blocked_to}{b.reason ? ` · ${b.reason}` : ""}</div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove(b.availability_id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
