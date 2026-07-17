import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api, useUser } from "@/lib/useUser";
import { money, daysBetween, fmtDate } from "@/lib/format";
import { StatusBadge } from "@/components/ui";

export default function VehicleDetail() {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useUser();
  const [vehicle, setVehicle] = useState<any>(null);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({ start_date: "", end_date: "", pickup_branch_id: "", dropoff_branch_id: "" });
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api<{ vehicle: any; blocks: any[] }>(`/api/vehicles/${id}`).then((d) => {
      setVehicle(d.vehicle);
      setBlocks(d.blocks);
      setForm((f) => ({ ...f, pickup_branch_id: String(d.vehicle.branch_id), dropoff_branch_id: String(d.vehicle.branch_id) }));
    });
    api<{ branches: any[] }>("/api/branches").then((d) => setBranches(d.branches));
  }, [id]);

  if (!vehicle) return <p className="text-sm text-gray-500">Loading…</p>;

  const rate = vehicle.base_rate_per_day ?? vehicle.category_rate;
  const days = form.start_date && form.end_date ? daysBetween(form.start_date, form.end_date) : 0;
  const estimate = days * (parseFloat(rate) || 0);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const reserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!user) { router.push("/login"); return; }
    setBusy(true);
    try {
      const { reservation } = await api<{ reservation: any }>("/api/reservations", {
        method: "POST",
        body: JSON.stringify({ vehicle_id: vehicle.vehicle_id, ...form }),
      });
      router.push(`/bookings/${reservation.reservation_id}`);
    } catch (err) {
      setMsg({ type: "err", text: (err as Error).message });
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <Link href="/vehicles" className="text-sm text-brand hover:underline">← Back to catalogue</Link>
        {vehicle.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vehicle.image_url} alt={vehicle.model} className="mt-3 h-64 w-full rounded-lg object-cover" />
        )}
        <div className="mt-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{vehicle.model}</h1>
          <StatusBadge status={vehicle.status} />
        </div>
        <p className="mt-1 text-sm text-gray-500">
          {vehicle.category_name} · {vehicle.fuel_type} · {vehicle.year} · {vehicle.reg_no}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="card"><dt className="text-gray-500">Daily rate</dt><dd className="font-semibold">{money(rate)}</dd></div>
          <div className="card"><dt className="text-gray-500">Home branch</dt><dd className="font-semibold">{vehicle.branch_name}</dd></div>
          <div className="card"><dt className="text-gray-500">Free km / day</dt><dd className="font-semibold">{vehicle.max_km_per_day}</dd></div>
          <div className="card"><dt className="text-gray-500">Licence required</dt><dd className="font-semibold">{vehicle.licence_class_required ?? "—"}</dd></div>
        </dl>
        {blocks.length > 0 && (
          <div className="mt-4 rounded-md bg-amber-50 p-3 text-xs text-amber-800">
            Unavailable (maintenance/hold):{" "}
            {blocks.map((b, i) => <span key={i}>{fmtDate(b.blocked_from)}–{fmtDate(b.blocked_to)}{i < blocks.length - 1 ? ", " : ""}</span>)}
          </div>
        )}
      </div>

      <form onSubmit={reserve} className="card h-fit space-y-4">
        <h2 className="text-lg font-semibold">Reserve this vehicle</h2>
        {msg && (
          <p className={`rounded-md px-3 py-2 text-sm ${msg.type === "err" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
            {msg.text}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Start date</label><input className="input" type="date" required value={form.start_date} onChange={set("start_date")} /></div>
          <div><label className="label">End date</label><input className="input" type="date" required value={form.end_date} onChange={set("end_date")} /></div>
        </div>
        <div>
          <label className="label">Pickup branch</label>
          <select className="input" value={form.pickup_branch_id} onChange={set("pickup_branch_id")}>
            {branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Drop-off branch (one-way allowed)</label>
          <select className="input" value={form.dropoff_branch_id} onChange={set("dropoff_branch_id")}>
            {branches.map((b) => <option key={b.branch_id} value={b.branch_id}>{b.branch_name}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm">
          <span className="text-gray-500">Estimated price {days > 0 ? `(${days} day${days > 1 ? "s" : ""})` : ""}</span>
          <span className="text-lg font-bold">{money(estimate)}</span>
        </div>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Reserving…" : user ? "Confirm reservation" : "Sign in to reserve"}
        </button>
        <p className="text-xs text-gray-400">
          A verified driving licence matching the vehicle class is required (BR-3). Overlapping or
          maintenance dates are rejected by the database (BR-1/BR-2).
        </p>
      </form>
    </div>
  );
}
