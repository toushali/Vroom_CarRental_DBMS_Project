import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "@/lib/useUser";
import { money } from "@/lib/format";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const router = useRouter();
  const { id } = router.query; // rental_id
  const [rental, setRental] = useState<any>(null);
  const [inspectionId, setInspectionId] = useState<number | null>(null);
  const [insp, setInsp] = useState({ overall_condition: "good", fuel_odometer_note: "" });
  const [photos, setPhotos] = useState<string[]>([""]);
  const [damages, setDamages] = useState<{ area: string; cost: string }[]>([]);
  const [ret, setRet] = useState({ odometer_in_km: "", fuel_level_in: "100" });
  const [bill, setBill] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api<{ rental: any }>(`/api/rentals/${id}`).then((d) => setRental(d.rental));
  }, [id]);

  const recordInspection = async () => {
    setErr("");
    try {
      const { inspection } = await api<{ inspection: any }>("/api/inspections", {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: rental.vehicle_id,
          rental_id: Number(id),
          inspection_type: "post",
          overall_condition: insp.overall_condition,
          fuel_odometer_note: insp.fuel_odometer_note,
          photos: photos.filter((u) => u.trim()).map((url) => ({ url, caption: "Post-rental" })),
        }),
      });
      setInspectionId(inspection.inspection_id);
    } catch (e) { setErr((e as Error).message); }
  };

  const addDamage = () => setDamages([...damages, { area: "", cost: "" }]);
  const setDamage = (i: number, k: "area" | "cost", v: string) =>
    setDamages(damages.map((d, idx) => (idx === i ? { ...d, [k]: v } : d)));

  const finalize = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      // Save any damage reports against the post inspection (BR-4 evidence).
      for (const d of damages) {
        if (!d.area && !d.cost) continue;
        await api("/api/damage-reports", {
          method: "POST",
          body: JSON.stringify({ inspection_id: inspectionId, damage_area_severity: d.area, estimated_cost: Number(d.cost) || 0 }),
        });
      }
      const { bill } = await api<{ bill: any }>(`/api/rentals/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ odometer_in_km: Number(ret.odometer_in_km) || null, fuel_level_in: Number(ret.fuel_level_in) || null }),
      });
      setBill(bill);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!rental) return <p className="text-sm text-gray-500">Loading…</p>;

  if (bill) {
    const line = (l: string, v: string) => <div className="flex justify-between py-1 text-sm"><span className="text-gray-500">{l}</span><span>{v}</span></div>;
    return (
      <div className="mx-auto max-w-lg">
        <PageTitle title="Bill generated" subtitle={`${rental.model} · ${rental.customer_name}`} />
        <div className="card">
          {line("Duration charges", money(bill.duration_charges))}
          {line("Extra-km charges", money(bill.extra_km_charges))}
          {line("Fuel charges", money(bill.fuel_charges))}
          {line("Damage charges", money(bill.damage_charges))}
          {line("Tax (18%)", money(bill.tax_amount))}
          <div className="flex justify-between border-t border-gray-200 py-2 text-base font-bold"><span>Total</span><span>{money(bill.total_amount)}</span></div>
        </div>
        <button onClick={() => router.push("/staff/bills")} className="btn-primary mt-4">Go to bills</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Return vehicle" subtitle={`${rental.model} · ${rental.customer_name}`} />
      {err && <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      {/* Step 1: post-rental inspection */}
      <div className="card mb-5">
        <h2 className="mb-3 font-semibold">1 · Post-rental inspection</h2>
        {inspectionId ? (
          <p className="text-sm text-green-700">Inspection recorded ✓</p>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="label">Overall condition</label>
              <select className="input" value={insp.overall_condition} onChange={(e) => setInsp({ ...insp, overall_condition: e.target.value })}>
                {["good", "fair", "poor"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <input className="input" placeholder="Note" value={insp.fuel_odometer_note} onChange={(e) => setInsp({ ...insp, fuel_odometer_note: e.target.value })} />
            <div className="space-y-2">
              {photos.map((p, i) => (
                <input key={i} className="input" placeholder="Photo URL (optional)" value={p}
                  onChange={(e) => setPhotos(photos.map((x, idx) => (idx === i ? e.target.value : x)))} />
              ))}
              <button type="button" onClick={() => setPhotos([...photos, ""])} className="text-sm text-brand hover:underline">+ Add another photo</button>
            </div>
            <button type="button" onClick={recordInspection} className="btn-outline">Record inspection</button>
          </div>
        )}
      </div>

      {/* Step 2: damage + return details */}
      <form onSubmit={finalize} className="card space-y-4">
        <h2 className="font-semibold">2 · Damage & return</h2>
        <div className="space-y-2">
          {damages.map((d, i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <input className="input" placeholder="Area / severity" value={d.area} onChange={(e) => setDamage(i, "area", e.target.value)} />
              <input className="input" type="number" placeholder="Est. cost ₹" value={d.cost} onChange={(e) => setDamage(i, "cost", e.target.value)} />
            </div>
          ))}
          <button type="button" onClick={addDamage} className="text-sm text-brand hover:underline" disabled={!inspectionId}>
            + Add damage report {!inspectionId && "(record inspection first)"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">In odometer (km)</label><input className="input" type="number" required value={ret.odometer_in_km} onChange={(e) => setRet({ ...ret, odometer_in_km: e.target.value })} /></div>
          <div><label className="label">In fuel (%)</label><input className="input" type="number" min={0} max={100} value={ret.fuel_level_in} onChange={(e) => setRet({ ...ret, fuel_level_in: e.target.value })} /></div>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Generating bill…" : "Complete return & generate bill"}</button>
        <p className="text-xs text-gray-400">Damage charges require a recorded post-rental inspection + damage report (BR-4, enforced by the database).</p>
      </form>
    </div>
  );
}

export default function Return() {
  return <Guard roles={["branch_staff", "administrator"]}><Inner /></Guard>;
}
