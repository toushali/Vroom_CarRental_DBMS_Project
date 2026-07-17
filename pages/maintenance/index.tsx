import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money, fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function Inner() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [form, setForm] = useState({ vehicle_id: "", type: "Service", scheduled_date: "", blocked_to: "", cost: "", notes: "" });
  const [err, setErr] = useState("");

  const load = () => api<{ maintenance: any[] }>("/api/maintenance").then((d) => setJobs(d.maintenance));
  useEffect(() => {
    load();
    api<{ vehicles: any[] }>("/api/vehicles").then((d) => setVehicles(d.vehicles));
  }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/maintenance", { method: "POST", body: JSON.stringify({ ...form, vehicle_id: Number(form.vehicle_id), cost: Number(form.cost) || 0 }) });
      setForm({ vehicle_id: "", type: "Service", scheduled_date: "", blocked_to: "", cost: "", notes: "" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };
  const complete = async (id: number) => {
    await api(`/api/maintenance/${id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) });
    load();
  };

  return (
    <div>
      <PageTitle title="Maintenance" subtitle="Schedule jobs (blocks availability + sets out-of-service); complete to restore (FR-7, UC-4)." />
      <form onSubmit={create} className="card mb-6 grid gap-3 md:grid-cols-6">
        {err && <p className="md:col-span-6 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <select className="input md:col-span-2" required value={form.vehicle_id} onChange={set("vehicle_id")}><option value="">Vehicle…</option>{vehicles.map((v) => <option key={v.vehicle_id} value={v.vehicle_id}>{v.model} · {v.reg_no}</option>)}</select>
        <input className="input" placeholder="Type" value={form.type} onChange={set("type")} />
        <div><label className="label text-xs">From</label><input className="input" type="date" required value={form.scheduled_date} onChange={set("scheduled_date")} /></div>
        <div><label className="label text-xs">Until</label><input className="input" type="date" value={form.blocked_to} onChange={set("blocked_to")} /></div>
        <input className="input" placeholder="Est. cost ₹" type="number" value={form.cost} onChange={set("cost")} />
        <input className="input md:col-span-5" placeholder="Notes" value={form.notes} onChange={set("notes")} />
        <button className="btn-primary">Schedule</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Vehicle</th><th className="th">Type</th><th className="th">Scheduled</th><th className="th">Cost</th><th className="th">Status</th><th className="th"></th></tr></thead>
          <tbody>
            {jobs.map((m) => (
              <tr key={m.maintenance_id} className="border-t border-gray-100">
                <td className="td">{m.model} · {m.reg_no}</td>
                <td className="td">{m.type}</td>
                <td className="td">{fmtDate(m.scheduled_date)}</td>
                <td className="td">{money(m.cost)}</td>
                <td className="td"><StatusBadge status={m.status} /></td>
                <td className="td text-right">{m.status !== "completed" && <button onClick={() => complete(m.maintenance_id)} className="btn-primary">Complete</button>}</td>
              </tr>
            ))}
            {jobs.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No maintenance jobs.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Maintenance() {
  return <Guard roles={["maintenance_technician", "fleet_manager", "administrator"]}><Inner /></Guard>;
}
