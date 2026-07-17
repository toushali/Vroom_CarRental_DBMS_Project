import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money, fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function Inner() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api("/api/reports").then(setData); }, []);
  if (!data) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div>
      <PageTitle title="Operations report" subtitle="Outstanding bills, active rentals and maintenance cost per branch (FR-9.3)." />
      <div className="space-y-6">
        <div className="card overflow-x-auto">
          <h2 className="mb-3 font-semibold">Outstanding bills</h2>
          <table className="w-full">
            <thead><tr><th className="th">Bill</th><th className="th">Vehicle</th><th className="th">Branch</th><th className="th">Total</th><th className="th">Status</th><th className="th">Billed</th></tr></thead>
            <tbody>
              {data.outstanding.map((b: any) => (
                <tr key={b.bill_id} className="border-t border-gray-100">
                  <td className="td">#{b.bill_id}</td><td className="td">{b.model}</td><td className="td">{b.branch_name}</td>
                  <td className="td font-medium">{money(b.total_amount)}</td><td className="td"><StatusBadge status={b.payment_status} /></td><td className="td">{fmtDate(b.billed_at)}</td>
                </tr>
              ))}
              {data.outstanding.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>None outstanding.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card overflow-x-auto">
            <h2 className="mb-3 font-semibold">Active rentals</h2>
            <table className="w-full">
              <thead><tr><th className="th">Vehicle</th><th className="th">Customer</th><th className="th">Branch</th></tr></thead>
              <tbody>
                {data.active.map((r: any) => (
                  <tr key={r.rental_id} className="border-t border-gray-100"><td className="td">{r.model}</td><td className="td">{r.customer_name}</td><td className="td">{r.branch_name}</td></tr>
                ))}
                {data.active.length === 0 && <tr><td className="td text-gray-500" colSpan={3}>No active rentals.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card overflow-x-auto">
            <h2 className="mb-3 font-semibold">Maintenance cost</h2>
            <table className="w-full">
              <thead><tr><th className="th">Branch</th><th className="th">Vehicle</th><th className="th">Jobs</th><th className="th">Cost</th></tr></thead>
              <tbody>
                {data.maintenance.map((m: any) => (
                  <tr key={m.vehicle_id} className="border-t border-gray-100"><td className="td">{m.branch_name}</td><td className="td">{m.reg_no}</td><td className="td">{m.jobs}</td><td className="td font-medium">{money(m.total_cost)}</td></tr>
                ))}
                {data.maintenance.length === 0 && <tr><td className="td text-gray-500" colSpan={4}>No maintenance recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminReports() {
  return <Guard roles={["administrator"]}><Inner /></Guard>;
}
