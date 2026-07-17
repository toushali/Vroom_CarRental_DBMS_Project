import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function AccountInner() {
  const [licences, setLicences] = useState<any[]>([]);
  const [form, setForm] = useState({ category: "LMV", issuing_state: "", issuing_date: "" });
  const [err, setErr] = useState("");

  const load = () => api<{ licences: any[] }>("/api/licences").then((d) => setLicences(d.licences));
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/licences", { method: "POST", body: JSON.stringify(form) });
      setForm({ category: "LMV", issuing_state: "", issuing_date: "" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div>
      <PageTitle title="My account" subtitle="Manage your driving licences. Staff verify them before you can confirm a reservation." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold">Driving licences</h2>
          {licences.length === 0 ? (
            <p className="text-sm text-gray-500">No licences yet. Add one below.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {licences.map((l) => (
                <li key={l.licence_id} className="flex items-center justify-between py-2 text-sm">
                  <span>Class <b>{l.category}</b> · {l.issuing_state || "—"} · {fmtDate(l.issuing_date)}</span>
                  <StatusBadge status={l.is_verified ? "confirmed" : "pending"} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <form onSubmit={add} className="card space-y-3">
          <h2 className="font-semibold">Add a licence</h2>
          {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          <div>
            <label className="label">Licence class</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {["LMV", "MCWG", "HMV", "LMV-NT"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Issuing state</label>
            <input className="input" value={form.issuing_state} onChange={(e) => setForm({ ...form, issuing_state: e.target.value })} />
          </div>
          <div>
            <label className="label">Issuing date</label>
            <input className="input" type="date" value={form.issuing_date} onChange={(e) => setForm({ ...form, issuing_date: e.target.value })} />
          </div>
          <button className="btn-primary w-full">Add licence</button>
        </form>
      </div>
    </div>
  );
}

export default function Account() {
  return <Guard roles={["customer"]}><AccountInner /></Guard>;
}
