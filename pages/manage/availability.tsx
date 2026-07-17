import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { fmtDate } from "@/lib/format";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [form, setForm] = useState({ vehicle_id: "", blocked_from: "", blocked_to: "", reason: "" });
  const [err, setErr] = useState("");

  const load = () => api<{ blocks: any[] }>("/api/availability").then((d) => setBlocks(d.blocks));
  useEffect(() => {
    load();
    api<{ vehicles: any[] }>("/api/vehicles").then((d) => setVehicles(d.vehicles));
  }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/availability", { method: "POST", body: JSON.stringify({ ...form, vehicle_id: Number(form.vehicle_id) }) });
      setForm({ vehicle_id: "", blocked_from: "", blocked_to: "", reason: "" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };
  const remove = async (id: number) => { await api(`/api/availability/${id}`, { method: "DELETE" }); load(); };

  return (
    <div>
      <PageTitle title="Fleet — availability blocks" subtitle="Dates a vehicle is unavailable; reservations overlapping a block are rejected (BR-2)." />
      <form onSubmit={create} className="card mb-6 grid gap-3 md:grid-cols-5">
        {err && <p className="md:col-span-5 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <select className="input md:col-span-2" required value={form.vehicle_id} onChange={set("vehicle_id")}><option value="">Vehicle…</option>{vehicles.map((v) => <option key={v.vehicle_id} value={v.vehicle_id}>{v.model} · {v.reg_no}</option>)}</select>
        <input className="input" type="date" required value={form.blocked_from} onChange={set("blocked_from")} />
        <input className="input" type="date" required value={form.blocked_to} onChange={set("blocked_to")} />
        <input className="input" placeholder="Reason" value={form.reason} onChange={set("reason")} />
        <button className="btn-primary md:col-span-5">Add block</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Vehicle</th><th className="th">From</th><th className="th">To</th><th className="th">Reason</th><th className="th"></th></tr></thead>
          <tbody>
            {blocks.map((b) => (
              <tr key={b.availability_id} className="border-t border-gray-100">
                <td className="td">{b.model} · {b.reg_no}</td>
                <td className="td">{fmtDate(b.blocked_from)}</td>
                <td className="td">{fmtDate(b.blocked_to)}</td>
                <td className="td">{b.reason}</td>
                <td className="td text-right"><button onClick={() => remove(b.availability_id)} className="text-sm text-red-600 hover:underline">Remove</button></td>
              </tr>
            ))}
            {blocks.length === 0 && <tr><td className="td text-gray-500" colSpan={5}>No blocks.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Availability() {
  return <Guard roles={["fleet_manager", "administrator"]}><Inner /></Guard>;
}
