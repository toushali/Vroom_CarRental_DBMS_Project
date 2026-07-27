import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/useUser";
import { fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function StaffInner() {
  const [reservations, setReservations] = useState<any[]>([]);
  useEffect(() => {
    api<{ reservations: any[] }>("/api/reservations").then((d) => setReservations(d.reservations));
  }, []);

  const toPickup = reservations.filter((r) => r.status === "confirmed" && !r.rental_id);
  const active = reservations.filter((r) => r.rental_id && r.status !== "completed");

  return (
    <div>
      <PageTitle title="Branch dashboard" subtitle="Today's pickups, active rentals and reservations." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold">Awaiting pickup ({toPickup.length})</h2>
          {toPickup.length === 0 ? <p className="text-sm text-gray-500">Nothing to pick up.</p> : (
            <ul className="divide-y divide-gray-100">
              {toPickup.map((r) => (
                <li key={r.reservation_id} className="flex items-center justify-between py-2 text-sm">
                  <span>{r.model} · {r.customer_name} · {fmtDate(r.start_date)}</span>
                  <Link href={`/staff/pickup/${r.reservation_id}`} className="btn-primary">Pick up</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Active rentals ({active.length})</h2>
          {active.length === 0 ? <p className="text-sm text-gray-500">No active rentals.</p> : (
            <ul className="divide-y divide-gray-100">
              {active.map((r) => (
                <li key={r.reservation_id} className="flex items-center justify-between py-2 text-sm">
                  <span className="flex items-center gap-2">
                    {r.model} · {r.customer_name}
                    {r.is_overdue && <StatusBadge status="overdue" />}
                  </span>
                  <Link href={`/staff/return/${r.rental_id}`} className="btn-outline">Return</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-6 flex gap-3">
        <Link href="/staff/reservations" className="btn-outline">Reservations & licences</Link>
        <Link href="/staff/bills" className="btn-outline">Bills</Link>
      </div>
    </div>
  );
}

export default function Staff() {
  return <Guard roles={["branch_staff", "administrator"]}><StaffInner /></Guard>;
}
