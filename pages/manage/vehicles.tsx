import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

const STATUSES = ["available", "reserved", "rented", "under_maintenance", "out_of_service"];

function Inner() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({ category_id: "", branch_id: "", reg_no: "", model: "", year: "", fuel_type: "petrol", base_rate_per_day: "", extra_km_charges: "", image_url: "" });
  const [err, setErr] = useState("");

  const load = () => api<{ vehicles: any[] }>("/api/vehicles").then((d) => setVehicles(d.vehicles));
  useEffect(() => {
    load();
    api<{ categories: any[] }>("/api/categories").then((d) => setCategories(d.categories));
    api<{ branches: any[] }>("/api/branches").then((d) => setBranches(d.branches));
  }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/vehicles", { method: "POST", body: JSON.stringify({
        ...form, category_id: Number(form.category_id), branch_id: Number(form.branch_id),
        year: Number(form.year) || null, base_rate_per_day: Number(form.base_rate_per_day) || null, extra_km_charges: Number(form.extra_km_charges) || null,
      }) });
      setForm({ category_id: "", branch_id: "", reg_no: "", model: "", year: "", fuel_type: "petrol", base_rate_per_day: "", extra_km_charges: "", image_url: "" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  const setStatus = async (id: number, status: string) => {
    await api(`/api/vehicles/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    load();
  };
  const remove = async (id: number) => {
    if (!confirm("Delete this vehicle?")) return;
    try { await api(`/api/vehicles/${id}`, { method: "DELETE" }); load(); }
    catch (e) { alert((e as Error).message); }
  };

  return (
    <div>
      <PageTitle title="Fleet — vehicles" subtitle="Add vehicles and manage status (FR-2.2/2.4)." />
      <form onSubmit={create} className="card mb-6 grid gap-3 md:grid-cols-4">
        {err && <p className="md:col-span-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <select className="input" required value={form.category_id} onChange={set("category_id")}><option value="">Category…</option>{categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select>
        <select className="input" required value={form.branch_id} onChange={set("branch_id")}><option value="">Branch…</option>{branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}</select>
        <input className="input" required placeholder="Reg no" value={form.reg_no} onChange={set("reg_no")} />
        <input className="input" required placeholder="Model" value={form.model} onChange={set("model")} />
        <input className="input" placeholder="Year" type="number" value={form.year} onChange={set("year")} />
        <select className="input" value={form.fuel_type} onChange={set("fuel_type")}>{["petrol", "diesel", "electric"].map((x) => <option key={x} value={x}>{x}</option>)}</select>
        <input className="input" placeholder="Rate/day ₹" type="number" value={form.base_rate_per_day} onChange={set("base_rate_per_day")} />
        <input className="input" placeholder="Image URL" value={form.image_url} onChange={set("image_url")} />
        <button className="btn-primary md:col-span-4">Add vehicle</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Reg</th><th className="th">Model</th><th className="th">Category</th><th className="th">Branch</th><th className="th">Rate</th><th className="th">Status</th><th className="th"></th></tr></thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.vehicle_id} className="border-t border-gray-100">
                <td className="td">{v.reg_no}</td>
                <td className="td">{v.model}</td>
                <td className="td">{v.category_name}</td>
                <td className="td">{v.branch_name}</td>
                <td className="td">{money(v.base_rate_per_day ?? v.category_rate)}</td>
                <td className="td">
                  <select className="rounded border border-gray-200 px-2 py-1 text-xs" value={v.status} onChange={(e) => setStatus(v.vehicle_id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                  </select>
                </td>
                <td className="td text-right"><button onClick={() => remove(v.vehicle_id)} className="text-sm text-red-600 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ManageVehicles() {
  return <Guard roles={["fleet_manager", "administrator"]}><Inner /></Guard>;
}
