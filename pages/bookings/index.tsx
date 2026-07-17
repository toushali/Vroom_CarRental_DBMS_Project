import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/useUser";
import { money, fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function BookingsInner() {
  const [rows, setRows] = useState<any[]>([]);
  const load = () => api<{ reservations: any[] }>("/api/reservations").then((d) => setRows(d.reservations));
  useEffect(() => { load(); }, []);

  const cancel = async (id: number) => {
    if (!confirm("Cancel this reservation?")) return;
    await api(`/api/reservations/${id}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
    load();
  };

  return (
    <div>
      <PageTitle title="My bookings" subtitle="Your reservations and their status." />
      {rows.length === 0 ? (
        <div className="card text-center text-sm text-gray-500">
          No reservations yet. <Link href="/vehicles" className="text-brand hover:underline">Browse vehicles</Link>.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.reservation_id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{r.model} <span className="text-xs text-gray-400">{r.reg_no}</span></p>
                <p className="text-sm text-gray-500">
                  {fmtDate(r.start_date)} → {fmtDate(r.end_date)} · {r.pickup_branch} → {r.dropoff_branch}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{money(r.price)}</span>
                <StatusBadge status={r.status} />
                <Link href={`/bookings/${r.reservation_id}`} className="btn-outline">Details</Link>
                {(r.status === "pending" || r.status === "confirmed") && (
                  <button onClick={() => cancel(r.reservation_id)} className="btn-danger">Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Bookings() {
  return <Guard roles={["customer"]}><BookingsInner /></Guard>;
}
