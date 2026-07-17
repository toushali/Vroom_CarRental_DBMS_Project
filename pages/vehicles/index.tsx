import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/useUser";
import { money } from "@/lib/format";
import { PageTitle, StatusBadge } from "@/components/ui";

export default function Catalogue() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [f, setF] = useState({ model: "", category: "", fuel: "", branch: "", from: "", to: "" });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && params.set(k, v));
    const { vehicles } = await api<{ vehicles: any[] }>(`/api/vehicles?${params.toString()}`);
    setVehicles(vehicles);
    setLoading(false);
  };

  useEffect(() => {
    api<{ categories: any[] }>("/api/categories").then((d) => setCategories(d.categories));
    api<{ branches: any[] }>("/api/branches").then((d) => setBranches(d.branches));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <div>
      <PageTitle title="Available vehicles" subtitle="Browse the fleet and reserve for your dates." />

      <div className="card mb-6 grid gap-3 md:grid-cols-6">
        <input className="input md:col-span-2" placeholder="Search model…" value={f.model} onChange={set("model")} />
        <select className="input" value={f.category} onChange={set("category")}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
        </select>
        <select className="input" value={f.fuel} onChange={set("fuel")}>
          <option value="">All fuel</option>
          {["petrol", "diesel", "electric"].map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <select className="input" value={f.branch} onChange={set("branch")}>
          <option value="">All branches</option>
          {branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}
        </select>
        <button className="btn-primary" onClick={load}>Search</button>
        <div className="md:col-span-3">
          <label className="label">Available from</label>
          <input className="input" type="date" value={f.from} onChange={set("from")} />
        </div>
        <div className="md:col-span-3">
          <label className="label">Available to</label>
          <input className="input" type="date" value={f.to} onChange={set("to")} />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : vehicles.length === 0 ? (
        <div className="card text-center text-sm text-gray-500">No vehicles match your filters.</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <Link key={v.vehicle_id} href={`/vehicles/${v.vehicle_id}`} className="card transition hover:shadow-md">
              {v.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.image_url} alt={v.model} className="mb-3 h-40 w-full rounded-md object-cover" />
              )}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{v.model}</h3>
                  <p className="text-xs text-gray-500">{v.category_name} · {v.fuel_type} · {v.branch_name}</p>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <p className="mt-3 text-sm font-medium">
                {money(v.base_rate_per_day ?? v.category_rate)}<span className="text-gray-500"> / day</span>
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
