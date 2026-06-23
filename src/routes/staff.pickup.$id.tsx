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
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/staff/pickup/$id")({
  head: () => ({ meta: [{ title: "Pickup — Vroom Staff" }] }),
  component: () => <RequireRole need="staff"><Pickup /></RequireRole>,
});

function Pickup() {
  const { id } = Route.useParams();
  const { staff } = useStaffProfile();
  const navigate = useNavigate();
  const [res, setRes] = useState<any>(null);
  const [existingRental, setExistingRental] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [condition, setCondition] = useState("good");
  const [odometer, setOdometer] = useState("");
  const [fuel, setFuel] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    (async () => {
      const { data: r } = await supabase.from("reservations")
        .select("*,vehicles(model,reg_no,vehicle_id),customers(name)").eq("reservation_id", id).maybeSingle();
      setRes(r);
      const { data: rn } = await supabase.from("rentals").select("rental_id").eq("reservation_id", id).maybeSingle();
      setExistingRental(rn);
      setLoading(false);
    })();
  }, [id]);

  const submit = async () => {
    if (!res) return;
    if (!odometer || !fuel) return toast.error("Enter odometer and fuel level");
    setSubmitting(true);
    const vehicleId = res.vehicle_id;
    // 1) pre-rental inspection
    const { error: iErr } = await supabase.from("inspections").insert({
      reservation_id: id, vehicle_id: vehicleId, staff_id: staff?.staff_id ?? null,
      inspection_types: "pre", overall_condition: condition,
      fuel_odometer_note: `Fuel ${fuel}% · Odo ${odometer} km`, notes: notes || null,
    });
    if (iErr) { setSubmitting(false); return toast.error(iErr.message); }
    // 2) create rental
    const { error: rErr } = await supabase.from("rentals").insert({
      reservation_id: id, vehicle_id: vehicleId, staff_id_issued: staff?.staff_id ?? null,
      actual_pickup_time: new Date().toISOString(), odometer_out_km: Number(odometer),
      fuel_level_out: fuel, rental_status: "active", start_date: res.start_date,
    });
    if (rErr) { setSubmitting(false); return toast.error(rErr.message); }
    // 3) vehicle -> rented, reservation -> active
    await supabase.from("vehicles").update({ status: "rented" }).eq("vehicle_id", vehicleId);
    await supabase.from("reservations").update({ status: "active" }).eq("reservation_id", id);
    setSubmitting(false);
    toast.success("Vehicle issued — rental active");
    navigate({ to: "/staff" });
  };

  if (loading) return <div className="mx-auto max-w-2xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-64 w-full rounded-lg" /></div>;
  if (!res) return <div className="mx-auto max-w-2xl px-6 py-16 text-center"><p className="text-muted-foreground mb-4">Reservation not found.</p><Link to="/staff"><Button variant="outline">Back</Button></Link></div>;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 fade-up">
      <Link to="/staff" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Staff dashboard</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Pick up vehicle</h1>
      <p className="text-sm text-muted-foreground mb-6">{res.vehicles?.model} ({res.vehicles?.reg_no}) · {res.customers?.name}</p>

      {existingRental ? (
        <div className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          This reservation has already been picked up.
        </div>
      ) : (
        <section className="border border-border rounded-lg p-6">
          <h2 className="font-semibold mb-4">Pre-rental inspection</h2>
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
            <div><Label>Odometer out (km)</Label><Input type="number" min="0" value={odometer} onChange={(e)=>setOdometer(e.target.value)} /></div>
          </div>
          <div className="mt-4"><Label>Notes</Label><Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} placeholder="Any pre-existing marks, scratches, etc." /></div>
          <div className="mt-5 flex justify-end">
            <Button onClick={submit} disabled={submitting}>{submitting ? "Issuing..." : "Confirm pickup & issue vehicle"}</Button>
          </div>
        </section>
      )}
    </div>
  );
}
