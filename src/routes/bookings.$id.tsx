import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/bookings/$id")({
  head: () => ({ meta: [{ title: "Booking — Vroom" }] }),
  component: BookingDetail,
});

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );
}

function BookingDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [res, setRes] = useState<any>(null);
  const [rental, setRental] = useState<any>(null);
  const [bill, setBill] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data: r } = await supabase.from("reservations")
      .select("*,vehicles(model,reg_no,fuel_type),pickup:branches!reservations_pickup_branch_id_fkey(branch_name,city_state),dropoff:branches!reservations_dropoff_branch_id_fkey(branch_name,city_state)")
      .eq("reservation_id", id).maybeSingle();
    setRes(r);
    if (r) {
      const { data: rn } = await supabase.from("rentals").select("*").eq("reservation_id", id).maybeSingle();
      setRental(rn);
      if (rn) {
        const { data: b } = await supabase.from("bills").select("*").eq("rental_id", rn.rental_id).maybeSingle();
        setBill(b);
      }
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  const cancel = async () => {
    const { error } = await supabase.from("reservations").update({ status: "cancelled" }).eq("reservation_id", id);
    if (error) return toast.error(error.message);
    toast.success("Cancelled");
    load();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10 space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!res) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="text-muted-foreground mb-4">Booking not found.</p>
        <Link to="/bookings"><Button variant="outline">Back to bookings</Button></Link>
      </div>
    );
  }

  const money = (n: number) => `₹${Number(n ?? 0).toFixed(2)}`;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 fade-up">
      <button onClick={() => navigate({ to: "/bookings" })} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5">
        <ArrowLeft className="h-4 w-4 mr-1" /> My bookings
      </button>

      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-semibold tracking-tight">{res.vehicles?.model}</h1>
        <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">{res.status}</span>
      </div>
      <p className="text-sm text-muted-foreground mb-6">{res.vehicles?.reg_no} · {res.vehicles?.fuel_type}</p>

      {/* Reservation */}
      <section className="border border-border rounded-lg p-5 mb-5">
        <h2 className="font-semibold mb-3">Reservation</h2>
        <Line label="From" value={new Date(res.start_date).toLocaleString()} />
        <Line label="To" value={new Date(res.end_date).toLocaleString()} />
        <Line label="Pickup" value={`${res.pickup?.branch_name ?? "—"}, ${res.pickup?.city_state ?? ""}`} />
        <Line label="Drop-off" value={`${res.dropoff?.branch_name ?? "—"}, ${res.dropoff?.city_state ?? ""}`} />
        <Line label="Estimated price" value={money(res.price)} strong />
        {res.status === "pending" && (
          <div className="mt-4 flex justify-end"><Button size="sm" variant="outline" onClick={cancel}>Cancel reservation</Button></div>
        )}
      </section>

      {/* Rental status */}
      {rental && (
        <section className="border border-border rounded-lg p-5 mb-5">
          <h2 className="font-semibold mb-3">Rental</h2>
          <Line label="Status" value={rental.rental_status ?? "—"} />
          {rental.actual_pickup_time && <Line label="Picked up" value={new Date(rental.actual_pickup_time).toLocaleString()} />}
          {rental.actual_dropoff_time && <Line label="Returned" value={new Date(rental.actual_dropoff_time).toLocaleString()} />}
          {rental.odometer_out_km != null && <Line label="Odometer out" value={`${rental.odometer_out_km} km`} />}
          {rental.odometer_in_km != null && <Line label="Odometer in" value={`${rental.odometer_in_km} km`} />}
        </section>
      )}

      {/* Bill */}
      <section className="border border-border rounded-lg p-5">
        <h2 className="font-semibold mb-3">Bill</h2>
        {bill ? (
          <>
            <Line label="Duration charges" value={money(bill.duration_charges)} />
            <Line label="Extra-km charges" value={money(bill.extra_km_charges)} />
            <Line label="Fuel charges" value={money(bill.fuel_charges)} />
            <Line label="Damage charges" value={money(bill.damage_charges)} />
            <Line label="Tax" value={money(bill.tax_amount)} />
            <div className="border-t border-border mt-2 pt-2">
              <Line label="Total" value={money(bill.total_amount)} strong />
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payment</span>
              <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${bill.payment_status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {bill.payment_status}{bill.payment_method ? ` · ${bill.payment_method}` : ""}
              </span>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No bill yet. A bill is generated by staff when the vehicle is returned.</p>
        )}
      </section>
    </div>
  );
}
