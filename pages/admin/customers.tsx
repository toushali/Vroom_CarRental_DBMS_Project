import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { fmtDate } from "@/lib/format";
import { Guard, PageTitle, StatusBadge } from "@/components/ui";

function Inner() {
  const [customers, setCustomers] = useState<any[]>([]);
  const load = () => api<{ customers: any[] }>("/api/customers").then((d) => setCustomers(d.customers));
  useEffect(() => { load(); }, []);

  const setStatus = async (id: number, status: string) => {
    await api(`/api/customers/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div>
      <PageTitle title="Customers" subtitle="Registered renters, licence status, and account state (FR-1.4)." />
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Licences</th><th className="th">Registered</th><th className="th">Status</th><th className="th"></th></tr></thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.customer_id} className="border-t border-gray-100">
                <td className="td font-medium">{c.name}</td>
                <td className="td">{c.email}</td>
                <td className="td">{c.verified_licences}/{c.total_licences} verified</td>
                <td className="td">{fmtDate(c.created_at)}</td>
                <td className="td"><StatusBadge status={c.status === "active" ? "available" : "cancelled"} /></td>
                <td className="td text-right">
                  {c.status === "active"
                    ? <button onClick={() => setStatus(c.customer_id, "suspended")} className="text-sm text-red-600 hover:underline">Suspend</button>
                    : <button onClick={() => setStatus(c.customer_id, "active")} className="text-sm text-brand hover:underline">Reactivate</button>}
                </td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No customers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Customers() {
  return <Guard roles={["administrator"]}><Inner /></Guard>;
}
