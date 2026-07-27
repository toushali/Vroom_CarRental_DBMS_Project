import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "@/lib/useUser";
import { fmtDate } from "@/lib/format";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const router = useRouter();
  const { id } = router.query; // reservation_id
  const [r, setR] = useState<any>(null);
  const [form, setForm] = useState({ odometer_out_km: "", fuel_level_out: "100", overall_condition: "good", fuel_odometer_note: "" });
  const [photos, setPhotos] = useState<string[]>([""]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api<{ reservation: any }>(`/api/reservations/${id}`).then((d) => setR(d.reservation));
  }, [id]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });
  const setPhoto = (i: number, v: string) => setPhotos(photos.map((p, idx) => (idx === i ? v : p)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { rental } = await api<{ rental: any }>("/api/rentals", {
        method: "POST",
        body: JSON.stringify({
          reservation_id: Number(id),
          odometer_out_km: Number(form.odometer_out_km) || null,
          fuel_level_out: Number(form.fuel_level_out) || null,
        }),
      });
      await api("/api/inspections", {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: r.vehicle_id,
          rental_id: rental.rental_id,
          inspection_type: "pre",
          overall_condition: form.overall_condition,
          fuel_odometer_note: form.fuel_odometer_note,
          photos: photos.filter((u) => u.trim()).map((url) => ({ url, caption: "Pre-rental" })),
        }),
      });
      router.push("/staff");
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  if (!r) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Pick up vehicle" subtitle={`${r.model} · ${r.customer_name} · ${fmtDate(r.start_date)}`} />
      <form onSubmit={submit} className="card space-y-4">
        {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Out odometer (km)</label><input className="input" type="number" required value={form.odometer_out_km} onChange={set("odometer_out_km")} /></div>
          <div><label className="label">Out fuel (%)</label><input className="input" type="number" min={0} max={100} value={form.fuel_level_out} onChange={set("fuel_level_out")} /></div>
        </div>
        <div>
          <label className="label">Pre-rental condition</label>
          <select className="input" value={form.overall_condition} onChange={set("overall_condition")}>
            {["good", "fair", "poor"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div><label className="label">Inspection note</label><input className="input" value={form.fuel_odometer_note} onChange={set("fuel_odometer_note")} placeholder="e.g. minor scratch on rear bumper" /></div>
        <div>
          <label className="label">Inspection photos (URLs)</label>
          <div className="space-y-2">
            {photos.map((p, i) => (
              <input key={i} className="input" value={p} onChange={(e) => setPhoto(i, e.target.value)} placeholder="https://…" />
            ))}
            <button type="button" onClick={() => setPhotos([...photos, ""])} className="text-sm text-brand hover:underline">+ Add another photo</button>
          </div>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating rental…" : "Create rental & issue vehicle"}</button>
      </form>
    </div>
  );
}

export default function Pickup() {
  return <Guard roles={["branch_staff", "administrator"]}><Inner /></Guard>;
}
