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
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/manage/vehicles")({
  head: () => ({ meta: [{ title: "Vehicles — Vroom Fleet" }] }),
  component: () => <RequireRole need="staff"><ManageVehicles /></RequireRole>,
});

const STATUSES = ["available", "reserved", "rented", "under_maintenance", "out_of_service"];
const empty = { reg_no: "", model: "", year: "", fuel_type: "", category_id: "", branch_id: "", base_rate_per_day: "", extra_km_charges: "", status: "available", image_url: "" };

function ManageVehicles() {
  const [rows, setRows] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      supabase.from("vehicles").select("*,vehicle_categories(category_name),branches(branch_name)").order("model"),
      supabase.from("vehicle_categories").select("category_id,category_name").order("category_name"),
      supabase.from("branches").select("branch_id,branch_name").order("branch_name"),
    ]).then(([v, c, b]) => { setRows(v.data ?? []); setCats(c.data ?? []); setBranches(b.data ?? []); setLoading(false); });
  };
  useEffect(load, []);

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(empty); setEditId(null); };

  const save = async () => {
    if (!form.reg_no || !form.model) return toast.error("Registration and model are required");
    if (!form.category_id || !form.branch_id) return toast.error("Category and branch are required");
    setSaving(true);
    const payload = {
      reg_no: form.reg_no, model: form.model, year: form.year ? Number(form.year) : null,
      fuel_type: form.fuel_type || null, category_id: form.category_id, branch_id: form.branch_id,
      base_rate_per_day: form.base_rate_per_day ? Number(form.base_rate_per_day) : null,
      extra_km_charges: form.extra_km_charges ? Number(form.extra_km_charges) : null,
      status: form.status, image_url: form.image_url || null,
    };
    const { error } = editId
      ? await supabase.from("vehicles").update(payload).eq("vehicle_id", editId)
      : await supabase.from("vehicles").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(editId ? "Vehicle updated" : "Vehicle added");
    reset(); load();
  };

  const edit = (v: any) => {
    setEditId(v.vehicle_id);
    setForm({
      reg_no: v.reg_no ?? "", model: v.model ?? "", year: v.year ? String(v.year) : "", fuel_type: v.fuel_type ?? "",
      category_id: v.category_id ?? "", branch_id: v.branch_id ?? "",
      base_rate_per_day: v.base_rate_per_day != null ? String(v.base_rate_per_day) : "",
      extra_km_charges: v.extra_km_charges != null ? String(v.extra_km_charges) : "",
      status: v.status ?? "available", image_url: v.image_url ?? "",
    });
  };

  const setStatus = async (v: any, status: string) => {
    const { error } = await supabase.from("vehicles").update({ status }).eq("vehicle_id", v.vehicle_id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 fade-up">
      <Link to="/manage" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Fleet</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Vehicles</h1>

      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-4">{editId ? "Edit vehicle" : "Add vehicle"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><Label>Registration no.</Label><Input value={form.reg_no} onChange={(e)=>set("reg_no", e.target.value)} /></div>
          <div><Label>Model</Label><Input value={form.model} onChange={(e)=>set("model", e.target.value)} /></div>
          <div><Label>Year</Label><Input type="number" value={form.year} onChange={(e)=>set("year", e.target.value)} /></div>
          <div><Label>Fuel type</Label><Input value={form.fuel_type} onChange={(e)=>set("fuel_type", e.target.value)} placeholder="Petrol / Diesel / EV" /></div>
          <div>
            <Label>Category</Label>
            <Select value={form.category_id} onValueChange={(v)=>set("category_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{cats.map((c) => <SelectItem key={c.category_id} value={c.category_id}>{c.category_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Home branch</Label>
            <Select value={form.branch_id} onValueChange={(v)=>set("branch_id", v)}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Base rate / day (₹)</Label><Input type="number" value={form.base_rate_per_day} onChange={(e)=>set("base_rate_per_day", e.target.value)} /></div>
          <div><Label>Extra-km charge (₹)</Label><Input type="number" value={form.extra_km_charges} onChange={(e)=>set("extra_km_charges", e.target.value)} /></div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v)=>set("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="md:col-span-3"><Label>Image URL</Label><Input value={form.image_url} onChange={(e)=>set("image_url", e.target.value)} placeholder="https://..." /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {editId && <Button variant="ghost" onClick={reset}>Cancel</Button>}
          <Button onClick={save} disabled={saving}>{saving ? "Saving..." : editId ? "Save changes" : "Add vehicle"}</Button>
        </div>
      </section>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
      ) : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No vehicles yet.</p>}
          {rows.map((v) => (
            <div key={v.vehicle_id} className="flex flex-wrap items-center justify-between gap-3 border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium">{v.model} <span className="text-muted-foreground text-sm">({v.reg_no})</span></div>
                <div className="text-xs text-muted-foreground">{v.vehicle_categories?.category_name} · {v.branches?.branch_name} · {v.fuel_type} · {v.year}</div>
              </div>
              <div className="flex items-center gap-2">
                <Select value={v.status} onValueChange={(s) => setStatus(v, s)}>
                  <SelectTrigger className="w-44 h-9 capitalize"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={() => edit(v)}>Edit</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
