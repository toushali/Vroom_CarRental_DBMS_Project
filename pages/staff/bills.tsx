import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money, fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function Inner() {
  const [bills, setBills] = useState<any[]>([]);
  const load = () => api<{ bills: any[] }>("/api/bills").then((d) => setBills(d.bills));
  useEffect(() => { load(); }, []);

  const markPaid = async (id: number) => {
    await api(`/api/bills/${id}`, { method: "PATCH", body: JSON.stringify({ payment_status: "paid", payment_method: "cash" }) });
    load();
  };

  return (
    <div>
      <PageTitle title="Bills" subtitle="Itemized rental bills. Mark as paid when settled (FR-6.5)." />
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Bill</th><th className="th">Vehicle</th><th className="th">Customer</th><th className="th">Total</th><th className="th">Status</th><th className="th">Billed</th><th className="th"></th></tr></thead>
          <tbody>
            {bills.map((b) => (
              <tr key={b.bill_id} className="border-t border-gray-100">
                <td className="td">#{b.bill_id}</td>
                <td className="td">{b.model}</td>
                <td className="td">{b.customer_name}</td>
                <td className="td font-medium">{money(b.total_amount)}</td>
                <td className="td"><StatusBadge status={b.payment_status} /></td>
                <td className="td">{fmtDate(b.billed_at)}</td>
                <td className="td text-right">
                  {b.payment_status !== "paid" && <button onClick={() => markPaid(b.bill_id)} className="btn-primary">Mark paid</button>}
                </td>
              </tr>
            ))}
            {bills.length === 0 && <tr><td className="td text-gray-500" colSpan={7}>No bills yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Bills() {
  return <Guard roles={["branch_staff", "fleet_manager", "administrator"]}><Inner /></Guard>;
}
