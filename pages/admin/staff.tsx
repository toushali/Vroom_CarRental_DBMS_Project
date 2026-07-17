import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { ROLE_LABELS } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

const ROLES = ["branch_staff", "fleet_manager", "maintenance_technician", "administrator"] as const;

function Inner() {
  const [staff, setStaff] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({ staff_name: "", email: "", password: "", role: "branch_staff", branch_id: "" });
  const [err, setErr] = useState("");

  const load = () => api<{ staff: any[] }>("/api/staff").then((d) => setStaff(d.staff));
  useEffect(() => {
    load();
    api<{ branches: any[] }>("/api/branches").then((d) => setBranches(d.branches));
  }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/staff", { method: "POST", body: JSON.stringify({ ...form, branch_id: form.branch_id ? Number(form.branch_id) : null }) });
      setForm({ staff_name: "", email: "", password: "", role: "branch_staff", branch_id: "" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };
  const changeRole = async (id: number, role: string) => { await api(`/api/staff/${id}`, { method: "PATCH", body: JSON.stringify({ role }) }); load(); };
  const toggle = async (s: any) => { await api(`/api/staff/${s.staff_id}`, { method: "PATCH", body: JSON.stringify({ is_active: !s.is_active }) }); load(); };

  return (
    <div>
      <PageTitle title="Staff & roles" subtitle="Create staff accounts and manage roles (FR-8.2)." />
      <form onSubmit={create} className="card mb-6 grid gap-3 md:grid-cols-5">
        {err && <p className="md:col-span-5 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <input className="input" required placeholder="Name" value={form.staff_name} onChange={set("staff_name")} />
        <input className="input" required type="email" placeholder="Email" value={form.email} onChange={set("email")} />
        <input className="input" required type="password" placeholder="Password" value={form.password} onChange={set("password")} />
        <select className="input" value={form.role} onChange={set("role")}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
        <select className="input" value={form.branch_id} onChange={set("branch_id")}><option value="">No branch</option>{branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}</select>
        <button className="btn-primary md:col-span-5">Create staff account</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Branch</th><th className="th">Active</th><th className="th"></th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.staff_id} className="border-t border-gray-100">
                <td className="td font-medium">{s.staff_name}</td>
                <td className="td">{s.email}</td>
                <td className="td">
                  <select className="rounded border border-gray-200 px-2 py-1 text-xs" value={s.role} onChange={(e) => changeRole(s.staff_id, e.target.value)}>
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </td>
                <td className="td">{s.branch_name || "—"}</td>
                <td className="td"><StatusBadge status={s.is_active ? "available" : "out_of_service"} /></td>
                <td className="td text-right"><button onClick={() => toggle(s)} className="text-sm text-brand hover:underline">{s.is_active ? "Deactivate" : "Activate"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StaffAdmin() {
  return <Guard roles={["administrator"]}><Inner /></Guard>;
}
