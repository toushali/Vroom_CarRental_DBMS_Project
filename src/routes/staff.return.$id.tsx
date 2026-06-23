import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { useStaffProfile } from "@/hooks/use-staff-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Plus, X } from "lucide-react";

export const Route = createFileRoute("/staff/return/$id")({
  head: () => ({ meta: [{ title: "Return — Vroom Staff" }] }),
  component: () => <RequireRole need="staff"><Return /></RequireRole>,
});

const TAX_RATE = 0.18; // 18% GST
type Damage = { area: string; cost: string };

function Return() {
  const { id } = Route.useParams();
  const { staff } = useStaffProfile();
  const navigate = useNavigate();
  const [res, setRes] = useState<any>(null);
  const [rental, setRental] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [condition, setCondition] = useState("good");
  const [odometer, setOdometer] = useState("");
  const [fuel, setFuel] = useState("");
  const [notes, setNotes] = useState("");
  const [damages, setDamages] = useState<Damage[]>([]);

  useEffect(() => {
    (async () => {
      const { data: r } = await supabase.from("reservations")
        .select("*,vehicles(model,reg_no,vehicle_id,base_rate_per_day,extra_km_charges,vehicle_categories(base_rate_per_day,extra_km_charge,fuel_surcharge_rate,max_km_per_day)),customers(name)")
        .eq("reservation_id", id).maybeSingle();
      setRes(r);
      const { data: rn } = await supabase.from("rentals").select("*").eq("reservation_id", id).maybeSingle();
      setRental(rn);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="mx-auto max-w-2xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-80 w-full rounded-lg" /></div>;
  if (!res) return <div className="mx-auto max-w-2xl px-6 py-16 text-center"><p className="text-muted-foreground mb-4">Reservation not found.</p><Link to="/staff"><Button variant="outline">Back</Button></Link></div>;
  if (!rental) return <div className="mx-auto max-w-2xl px-6 py-16 text-center"><p className="text-muted-foreground mb-4">No active rental for this reservation.</p><Link to="/staff"><Button variant="outline">Back</Button></Link></div>;
  if (rental.rental_status === "returned") return <div className="mx-auto max-w-2xl px-6 py-16 text-center"><p className="text-muted-foreground mb-4">This rental has already been returned.</p><Link to="/staff"><Button variant="outline">Back</Button></Link></div>;

  const cat = res.vehicles?.vehicle_categories ?? {};
  const baseRate = Number(res.vehicles?.base_rate_per_day ?? cat.base_rate_per_day ?? 0);
  const extraKmRate = Number(res.vehicles?.extra_km_charges ?? cat.extra_km_charge ?? 0);
  const fuelRate = Number(cat.fuel_surcharge_rate ?? 0);
  const maxKmPerDay = Number(cat.max_km_per_day ?? 0);

  const days = Math.max(1, Math.ceil((new Date(res.end_date).getTime() - new Date(res.start_date).getTime()) / 86400000));
  const odoOut = Number(rental.odometer_out_km ?? 0);
  const odoIn = odometer ? Number(odometer) : odoOut;
  const distance = Math.max(0, odoIn - odoOut);
  const allowance = maxKmPerDay * days;
  const extraKm = Math.max(0, distance - allowance);

  const fuelOut = Number(rental.fuel_level_out ?? 0);
  const fuelIn = fuel ? Number(fuel) : fuelOut;
  const fuelDeficit = Math.max(0, fuelOut - fuelIn);

  const durationCharges = days * baseRate;
  const extraKmCharges = extraKm * extraKmRate;
  const fuelCharges = fuelDeficit * fuelRate;
  const damageCharges = damages.reduce((s, d) => s + (Number(d.cost) || 0), 0);
  const subtotal = durationCharges + extraKmCharges + fuelCharges + damageCharges;
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const money = (n: number) => `₹${n.toFixed(2)}`;

  const addDamage = () => setDamages((d) => [...d, { area: "", cost: "" }]);
  const setDamage = (i: number, k: keyof Damage, v: string) => setDamages((d) => d.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const rmDamage = (i: number) => setDamages((d) => d.filter((_, j) => j !== i));

  const submit = async () => {
    if (!odometer || !fuel) return toast.error("Enter return odometer and fuel level");
    if (odoIn < odoOut) return toast.error("Return odometer can't be less than pickup odometer");
    setSubmitting(true);
    const vehicleId = res.vehicle_id;

    // 1) post-rental inspection (returns id)
    const { data: insp, error: iErr } = await supabase.from("inspections").insert({
      reservation_id: id, vehicle_id: vehicleId, staff_id: staff?.staff_id ?? null,
      inspection_types: "post", overall_condition: condition,
      fuel_odometer_note: `Fuel ${fuel}% · Odo ${odometer} km`, notes: notes || null,
    }).select("inspection_id").single();
    if (iErr || !insp) { setSubmitting(false); return toast.error(iErr?.message ?? "Inspection failed"); }

    // 2) damage reports (BR-4: tied to this post inspection)
    const validDamages = damages.filter((d) => d.area && Number(d.cost) > 0);
    if (validDamages.length) {
      const { error: dErr } = await supabase.from("damage_reports").insert(
        validDamages.map((d) => ({ inspection_id: insp.inspection_id, damage_area_severity: d.area, estimated_cost: Number(d.cost), status: "open" }))
      );
      if (dErr) { setSubmitting(false); return toast.error(dErr.message); }
    }

    // 3) bill
    const { error: bErr } = await supabase.from("bills").insert({
      rental_id: rental.rental_id, vehicle_id: vehicleId,
      duration_charges: durationCharges, extra_km_charges: extraKmCharges,
      fuel_charges: fuelCharges, damage_charges: damageCharges,
      tax_amount: tax, total_amount: total, payment_status: "unpaid",
    });
    if (bErr) { setSubmitting(false); return toast.error(bErr.message); }

    // 4) rental returned, 5) vehicle available at drop-off branch, 6) reservation completed
    await supabase.from("rentals").update({
      actual_dropoff_time: new Date().toISOString(), odometer_in_km: odoIn,
      fuel_level_in: fuel, rental_status: "returned",
    }).eq("rental_id", rental.rental_id);
    await supabase.from("vehicles").update({ status: "available", branch_id: res.dropoff_branch_id }).eq("vehicle_id", vehicleId);
    await supabase.from("reservations").update({ status: "completed", distance }).eq("reservation_id", id);

    setSubmitting(false);
    toast.success("Returned & billed");
    navigate({ to: "/staff/bills" });
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 fade-up">
      <Link to="/staff" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Staff dashboard</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Return vehicle</h1>
      <p className="text-sm text-muted-foreground mb-6">{res.vehicles?.model} ({res.vehicles?.reg_no}) · {res.customers?.name} · out at {odoOut} km / {fuelOut}%</p>

      <section className="border border-border rounded-lg p-6 mb-5">
        <h2 className="font-semibold mb-4">Post-rental inspection</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Overall condition</Label>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="excellent">Excellent</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="poor">Poor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Fuel level (%)</Label><Input type="number" min="0" max="100" value={fuel} onChange={(e)=>setFuel(e.target.value)} /></div>
          <div><Label>Odometer in (km)</Label><Input type="number" min={odoOut} value={odometer} onChange={(e)=>setOdometer(e.target.value)} /></div>
        </div>
        <div className="mt-4"><Label>Notes</Label><Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} /></div>

        {/* Damage reports */}
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex items-center justify-between mb-2">
            <Label>Damage reports</Label>
            <Button size="sm" variant="ghost" onClick={addDamage}><Plus className="h-4 w-4 mr-1" />Add</Button>
          </div>
          {damages.length === 0 && <p className="text-xs text-muted-foreground">No damage recorded.</p>}
          <div className="space-y-2">
            {damages.map((d, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Input placeholder="Area / severity (e.g. Front bumper, minor)" value={d.area} onChange={(e)=>setDamage(i, "area", e.target.value)} />
                <Input type="number" min="0" placeholder="Cost ₹" className="w-32" value={d.cost} onChange={(e)=>setDamage(i, "cost", e.target.value)} />
                <Button size="icon" variant="ghost" onClick={() => rmDamage(i)}><X className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bill preview */}
      <section className="border border-border rounded-lg p-6">
        <h2 className="font-semibold mb-3">Bill preview</h2>
        <p className="text-xs text-muted-foreground mb-3">{days} day(s) · {distance} km driven · allowance {allowance} km{extraKm > 0 ? ` · ${extraKm} km extra` : ""}</p>
        <Row label="Duration charges" value={money(durationCharges)} />
        <Row label="Extra-km charges" value={money(extraKmCharges)} />
        <Row label="Fuel charges" value={money(fuelCharges)} />
        <Row label="Damage charges" value={money(damageCharges)} />
        <Row label={`Tax (${Math.round(TAX_RATE * 100)}%)`} value={money(tax)} />
        <div className="border-t border-border mt-2 pt-2"><Row label="Total" value={money(total)} strong /></div>
        <div className="mt-5 flex justify-end">
          <Button onClick={submit} disabled={submitting}>{submitting ? "Processing..." : "Complete return & generate bill"}</Button>
        </div>
      </section>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );
}
