import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

const EMPTY = { branch_name: "", city_state: "", address: "", phone_no: "", email: "" };

function Inner() {
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [err, setErr] = useState("");

  const load = () => api<{ branches: any[] }>("/api/branches").then((d) => setBranches(d.branches));
  useEffect(() => { load(); }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const startEdit = (b: any) => {
    setEditId(b.branch_id);
    setForm({ branch_name: b.branch_name, city_state: b.city_state, address: b.address || "", phone_no: b.phone_no || "", email: b.email || "" });
  };
  const cancelEdit = () => { setEditId(null); setForm({ ...EMPTY }); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      if (editId) await api(`/api/branches/${editId}`, { method: "PUT", body: JSON.stringify(form) });
      else await api("/api/branches", { method: "POST", body: JSON.stringify(form) });
      cancelEdit();
      load();
    } catch (e) { setErr((e as Error).message); }
  };
  const toggle = async (b: any) => { await api(`/api/branches/${b.branch_id}`, { method: "PUT", body: JSON.stringify({ is_active: !b.is_active }) }); load(); };
  const remove = async (b: any) => {
    if (!confirm(`Delete branch "${b.branch_name}"?`)) return;
    try { await api(`/api/branches/${b.branch_id}`, { method: "DELETE" }); load(); }
    catch (e) { alert((e as Error).message + " (a branch with vehicles/staff cannot be deleted — deactivate it instead)"); }
  };

  return (
    <div>
      <PageTitle title="Branches" subtitle="Create, edit and manage rental locations (FR-8.1)." />
      <form onSubmit={save} className="card mb-6 grid gap-3 md:grid-cols-5">
        {err && <p className="md:col-span-5 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        {editId && <p className="md:col-span-5 text-sm font-medium text-gray-600">Editing branch #{editId}</p>}
        <input className="input" required placeholder="Branch name" value={form.branch_name} onChange={set("branch_name")} />
        <input className="input" required placeholder="City, State" value={form.city_state} onChange={set("city_state")} />
        <input className="input" placeholder="Address" value={form.address} onChange={set("address")} />
        <input className="input" placeholder="Phone" value={form.phone_no} onChange={set("phone_no")} />
        <input className="input" placeholder="Email" value={form.email} onChange={set("email")} />
        <div className="md:col-span-5 flex gap-2">
          <button className="btn-primary">{editId ? "Save changes" : "Add branch"}</button>
          {editId && <button type="button" onClick={cancelEdit} className="btn-outline">Cancel</button>}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">City</th><th className="th">Phone</th><th className="th">Active</th><th className="th"></th></tr></thead>
          <tbody>
            {branches.map((b) => (
              <tr key={b.branch_id} className="border-t border-gray-100">
                <td className="td font-medium">{b.branch_name}</td>
                <td className="td">{b.city_state}</td>
                <td className="td">{b.phone_no || "—"}</td>
                <td className="td"><StatusBadge status={b.is_active ? "available" : "out_of_service"} /></td>
                <td className="td text-right">
                  <button onClick={() => startEdit(b)} className="mr-3 text-sm text-brand hover:underline">Edit</button>
                  <button onClick={() => toggle(b)} className="mr-3 text-sm text-brand hover:underline">{b.is_active ? "Deactivate" : "Activate"}</button>
                  <button onClick={() => remove(b)} className="text-sm text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Branches() {
  return <Guard roles={["administrator"]}><Inner /></Guard>;
}
