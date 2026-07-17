import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/useUser";
import { fmtDate, money } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function Inner() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [licences, setLicences] = useState<any[]>([]);

  const load = () => {
    api<{ reservations: any[] }>("/api/reservations").then((d) => setReservations(d.reservations));
    api<{ licences: any[] }>("/api/licences").then((d) => setLicences(d.licences));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (id: number, status: string) => {
    try {
      await api(`/api/reservations/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      load();
    } catch (e) { alert((e as Error).message); }
  };
  const verify = async (id: number, is_verified: boolean) => {
    await api(`/api/licences/${id}`, { method: "PATCH", body: JSON.stringify({ is_verified }) });
    load();
  };

  const unverified = licences.filter((l) => !l.is_verified);

  return (
    <div>
      <PageTitle title="Reservations & licences" subtitle="Confirm reservations and verify customer licences (FR-1.3)." />

      <div className="card mb-6">
        <h2 className="mb-3 font-semibold">Licences awaiting verification ({unverified.length})</h2>
        {unverified.length === 0 ? <p className="text-sm text-gray-500">All licences verified.</p> : (
          <table className="w-full">
            <thead><tr><th className="th">Customer</th><th className="th">Class</th><th className="th">State</th><th className="th">Issued</th><th className="th"></th></tr></thead>
            <tbody>
              {unverified.map((l) => (
                <tr key={l.licence_id} className="border-t border-gray-100">
                  <td className="td">{l.customer_name}</td>
                  <td className="td">{l.category}</td>
                  <td className="td">{l.issuing_state || "—"}</td>
                  <td className="td">{fmtDate(l.issuing_date)}</td>
                  <td className="td text-right"><button onClick={() => verify(l.licence_id, true)} className="btn-primary">Verify</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">All reservations</h2>
        <table className="w-full">
          <thead><tr><th className="th">Vehicle</th><th className="th">Customer</th><th className="th">Dates</th><th className="th">Price</th><th className="th">Status</th><th className="th"></th></tr></thead>
          <tbody>
            {reservations.map((r) => (
              <tr key={r.reservation_id} className="border-t border-gray-100">
                <td className="td">{r.model}</td>
                <td className="td">{r.customer_name}</td>
                <td className="td">{fmtDate(r.start_date)}–{fmtDate(r.end_date)}</td>
                <td className="td">{money(r.price)}</td>
                <td className="td"><StatusBadge status={r.status} /></td>
                <td className="td text-right">
                  {r.status === "pending" && <button onClick={() => setStatus(r.reservation_id, "confirmed")} className="btn-primary mr-2">Confirm</button>}
                  {r.status === "confirmed" && !r.rental_id && <Link href={`/staff/pickup/${r.reservation_id}`} className="btn-outline">Pickup</Link>}
                  {r.rental_id && <Link href={`/staff/return/${r.rental_id}`} className="btn-outline">Return</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StaffReservations() {
  return <Guard roles={["branch_staff", "administrator"]}><Inner /></Guard>;
}
