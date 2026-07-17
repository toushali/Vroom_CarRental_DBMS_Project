import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api } from "@/lib/useUser";
import { money, fmtDate, fmtDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui";

export default function BookingDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [r, setR] = useState<any>(null);
  const [bill, setBill] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    api<{ reservation: any; bill: any }>(`/api/reservations/${id}`).then((d) => { setR(d.reservation); setBill(d.bill); });
  }, [id]);

  if (!r) return <p className="text-sm text-gray-500">Loading…</p>;

  const line = (label: string, val: string) => (
    <div className="flex justify-between py-1 text-sm"><span className="text-gray-500">{label}</span><span>{val}</span></div>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/bookings" className="text-sm text-brand hover:underline">← My bookings</Link>
      <div className="card mt-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{r.model}</h1>
          <StatusBadge status={r.status} />
        </div>
        <p className="text-sm text-gray-500">{r.reg_no}</p>
        <div className="mt-4 divide-y divide-gray-100">
          {line("Dates", `${fmtDate(r.start_date)} → ${fmtDate(r.end_date)}`)}
          {line("Pickup branch", r.pickup_branch)}
          {line("Drop-off branch", r.dropoff_branch)}
          {line("Estimated price", money(r.price))}
        </div>
      </div>

      {bill && (
        <div className="card mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Bill</h2>
            <StatusBadge status={bill.payment_status} />
          </div>
          <div className="divide-y divide-gray-100">
            {line("Duration charges", money(bill.duration_charges))}
            {line("Extra-km charges", money(bill.extra_km_charges))}
            {line("Fuel charges", money(bill.fuel_charges))}
            {line("Damage charges", money(bill.damage_charges))}
            {line("Tax", money(bill.tax_amount))}
            <div className="flex justify-between py-2 text-base font-bold"><span>Total</span><span>{money(bill.total_amount)}</span></div>
          </div>
          <p className="mt-2 text-xs text-gray-400">Billed {fmtDateTime(bill.billed_at)}</p>
        </div>
      )}
    </div>
  );
}
