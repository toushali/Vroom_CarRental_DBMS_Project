import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money } from "@/lib/format";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", licence_class_required: "LMV", description: "", base_rate_per_day: "", extra_km_charge: "", fuel_surcharge_rate: "", max_km_per_day: "200" });
  const [err, setErr] = useState("");

  const load = () => api<{ categories: any[] }>("/api/categories").then((d) => setCategories(d.categories));
  useEffect(() => { load(); }, []);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/categories", { method: "POST", body: JSON.stringify({
        ...form, base_rate_per_day: Number(form.base_rate_per_day) || 0, extra_km_charge: Number(form.extra_km_charge) || 0,
        fuel_surcharge_rate: Number(form.fuel_surcharge_rate) || 0, max_km_per_day: Number(form.max_km_per_day) || 200,
      }) });
      setForm({ name: "", licence_class_required: "LMV", description: "", base_rate_per_day: "", extra_km_charge: "", fuel_surcharge_rate: "", max_km_per_day: "200" });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div>
      <PageTitle title="Fleet — categories" subtitle="Define pricing and licence class per category (FR-2.1)." />
      <form onSubmit={create} className="card mb-6 grid gap-3 md:grid-cols-4">
        {err && <p className="md:col-span-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <input className="input" required placeholder="Name" value={form.name} onChange={set("name")} />
        <select className="input" value={form.licence_class_required} onChange={set("licence_class_required")}>{["LMV", "MCWG", "HMV"].map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <input className="input" placeholder="Base rate/day ₹" type="number" value={form.base_rate_per_day} onChange={set("base_rate_per_day")} />
        <input className="input" placeholder="Extra km ₹" type="number" value={form.extra_km_charge} onChange={set("extra_km_charge")} />
        <input className="input" placeholder="Fuel surcharge ₹/%" type="number" value={form.fuel_surcharge_rate} onChange={set("fuel_surcharge_rate")} />
        <input className="input" placeholder="Max km/day" type="number" value={form.max_km_per_day} onChange={set("max_km_per_day")} />
        <input className="input md:col-span-2" placeholder="Description" value={form.description} onChange={set("description")} />
        <button className="btn-primary md:col-span-4">Add category</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Licence</th><th className="th">Base/day</th><th className="th">Extra km</th><th className="th">Fuel/%</th><th className="th">Max km/day</th></tr></thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.category_id} className="border-t border-gray-100">
                <td className="td font-medium">{c.name}</td>
                <td className="td">{c.licence_class_required}</td>
                <td className="td">{money(c.base_rate_per_day)}</td>
                <td className="td">{money(c.extra_km_charge)}</td>
                <td className="td">{money(c.fuel_surcharge_rate)}</td>
                <td className="td">{c.max_km_per_day}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ManageCategories() {
  return <Guard roles={["fleet_manager", "administrator"]}><Inner /></Guard>;
}
