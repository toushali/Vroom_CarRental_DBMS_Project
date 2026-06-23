import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/manage/categories")({
  head: () => ({ meta: [{ title: "Categories — Vroom Fleet" }] }),
  component: () => <RequireRole need="staff"><Categories /></RequireRole>,
});

type Cat = {
  category_id: string; category_name: string; licence_class_required: string | null; description: string | null;
  base_rate_per_day: number; extra_km_charge: number; fuel_surcharge_rate: number; max_km_per_day: number;
};
const empty = { category_name: "", licence_class_required: "", description: "", base_rate_per_day: "", extra_km_charge: "", fuel_surcharge_rate: "", max_km_per_day: "" };

function Categories() {
  const [rows, setRows] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    supabase.from("vehicle_categories").select("*").order("category_name").then(({ data }) => { setRows((data as Cat[]) ?? []); setLoading(false); });
  };
  useEffect(load, []);

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(empty); setEditId(null); };

  const save = async () => {
    if (!form.category_name) return toast.error("Category name is required");
    setSaving(true);
    const payload = {
      category_name: form.category_name,
      licence_class_required: form.licence_class_required || null,
      description: form.description || null,
      base_rate_per_day: Number(form.base_rate_per_day) || 0,
      extra_km_charge: Number(form.extra_km_charge) || 0,
      fuel_surcharge_rate: Number(form.fuel_surcharge_rate) || 0,
      max_km_per_day: Number(form.max_km_per_day) || 0,
    };
    const { error } = editId
      ? await supabase.from("vehicle_categories").update(payload).eq("category_id", editId)
      : await supabase.from("vehicle_categories").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(editId ? "Category updated" : "Category created");
    reset(); load();
  };

  const edit = (c: Cat) => {
    setEditId(c.category_id);
    setForm({
      category_name: c.category_name, licence_class_required: c.licence_class_required ?? "", description: c.description ?? "",
      base_rate_per_day: String(c.base_rate_per_day), extra_km_charge: String(c.extra_km_charge),
      fuel_surcharge_rate: String(c.fuel_surcharge_rate), max_km_per_day: String(c.max_km_per_day),
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/manage" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Fleet</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Vehicle categories</h1>

      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-4">{editId ? "Edit category" : "Add category"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Name</Label><Input value={form.category_name} onChange={(e)=>set("category_name", e.target.value)} placeholder="e.g. Hatchback" /></div>
          <div><Label>Licence class required</Label><Input value={form.licence_class_required} onChange={(e)=>set("licence_class_required", e.target.value)} placeholder="e.g. LMV" /></div>
          <div className="md:col-span-2"><Label>Description</Label><Input value={form.description} onChange={(e)=>set("description", e.target.value)} /></div>
          <div><Label>Base rate / day (₹)</Label><Input type="number" value={form.base_rate_per_day} onChange={(e)=>set("base_rate_per_day", e.target.value)} /></div>
          <div><Label>Extra-km charge (₹)</Label><Input type="number" value={form.extra_km_charge} onChange={(e)=>set("extra_km_charge", e.target.value)} /></div>
          <div><Label>Fuel surcharge / % (₹)</Label><Input type="number" value={form.fuel_surcharge_rate} onChange={(e)=>set("fuel_surcharge_rate", e.target.value)} /></div>
          <div><Label>Max km / day</Label><Input type="number" value={form.max_km_per_day} onChange={(e)=>set("max_km_per_day", e.target.value)} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {editId && <Button variant="ghost" onClick={reset}>Cancel</Button>}
          <Button onClick={save} disabled={saving}>{saving ? "Saving..." : editId ? "Save changes" : "Add category"}</Button>
        </div>
      </section>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
      ) : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No categories yet.</p>}
          {rows.map((c) => (
            <div key={c.category_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium">{c.category_name} {c.licence_class_required && <span className="text-xs text-muted-foreground">· Class {c.licence_class_required}</span>}</div>
                <div className="text-xs text-muted-foreground">₹{c.base_rate_per_day}/day · ₹{c.extra_km_charge}/extra-km · {c.max_km_per_day} km/day allowance</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => edit(c)}>Edit</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
