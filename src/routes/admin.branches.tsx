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

export const Route = createFileRoute("/admin/branches")({
  head: () => ({ meta: [{ title: "Branches — Vroom Admin" }] }),
  component: () => <RequireRole need="admin"><Branches /></RequireRole>,
});

type Branch = {
  branch_id: string; branch_name: string; city_state: string;
  address: string | null; phone_no: string | null; email: string | null; is_active: boolean;
};
const empty = { branch_name: "", city_state: "", address: "", phone_no: "", email: "" };

function Branches() {
  const [rows, setRows] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    supabase.from("branches").select("*").order("branch_name").then(({ data }) => { setRows((data as Branch[]) ?? []); setLoading(false); });
  };
  useEffect(load, []);

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(empty); setEditId(null); };

  const save = async () => {
    if (!form.branch_name || !form.city_state) return toast.error("Name and city/state are required");
    setSaving(true);
    const payload = { branch_name: form.branch_name, city_state: form.city_state, address: form.address || null, phone_no: form.phone_no || null, email: form.email || null };
    const { error } = editId
      ? await supabase.from("branches").update(payload).eq("branch_id", editId)
      : await supabase.from("branches").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(editId ? "Branch updated" : "Branch created");
    reset(); load();
  };

  const edit = (b: Branch) => {
    setEditId(b.branch_id);
    setForm({ branch_name: b.branch_name, city_state: b.city_state, address: b.address ?? "", phone_no: b.phone_no ?? "", email: b.email ?? "" });
  };

  const toggleActive = async (b: Branch) => {
    const { error } = await supabase.from("branches").update({ is_active: !b.is_active }).eq("branch_id", b.branch_id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/admin" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Admin</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Branches</h1>

      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-4">{editId ? "Edit branch" : "Add branch"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Branch name</Label><Input value={form.branch_name} onChange={(e)=>set("branch_name", e.target.value)} /></div>
          <div><Label>City / state</Label><Input value={form.city_state} onChange={(e)=>set("city_state", e.target.value)} /></div>
          <div className="md:col-span-2"><Label>Address</Label><Input value={form.address} onChange={(e)=>set("address", e.target.value)} /></div>
          <div><Label>Phone</Label><Input value={form.phone_no} onChange={(e)=>set("phone_no", e.target.value)} /></div>
          <div><Label>Email</Label><Input value={form.email} onChange={(e)=>set("email", e.target.value)} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {editId && <Button variant="ghost" onClick={reset}>Cancel</Button>}
          <Button onClick={save} disabled={saving}>{saving ? "Saving..." : editId ? "Save changes" : "Add branch"}</Button>
        </div>
      </section>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
      ) : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No branches yet.</p>}
          {rows.map((b) => (
            <div key={b.branch_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium flex items-center gap-2">{b.branch_name}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${b.is_active ? "bg-emerald-100 text-emerald-700" : "bg-secondary text-muted-foreground"}`}>{b.is_active ? "active" : "inactive"}</span>
                </div>
                <div className="text-xs text-muted-foreground">{b.city_state}{b.phone_no ? ` · ${b.phone_no}` : ""}{b.email ? ` · ${b.email}` : ""}</div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => edit(b)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(b)}>{b.is_active ? "Deactivate" : "Activate"}</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
