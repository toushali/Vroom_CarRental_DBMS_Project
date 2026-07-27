import { useEffect, useState } from "react";
import { api } from "@/lib/useUser";
import { money } from "@/lib/format";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState({ from: "", to: "" });

  const load = (from?: string, to?: string) => {
    const qs = from && to ? `?from=${from}&to=${to}` : "";
    api(`/api/reports${qs}`).then(setData);
  };
  useEffect(() => { load(); }, []);

  const apply = () => load(range.from, range.to);
  const clear = () => { setRange({ from: "", to: "" }); load(); };

  if (!data) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div>
      <PageTitle title="Reports" subtitle="Fleet utilization and revenue (FR-9.1/9.2), read from database views." />

      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Revenue from</label>
          <input className="input" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        </div>
        <div>
          <label className="label">to</label>
          <input className="input" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        </div>
        <button className="btn-primary" onClick={apply} disabled={!range.from || !range.to}>Apply period</button>
        {data.period && <button className="btn-outline" onClick={clear}>Clear</button>}
        {data.period && (
          <span className="text-sm text-gray-500">Revenue shown for {data.period.from} → {data.period.to}</span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card overflow-x-auto">
          <h2 className="mb-3 font-semibold">Fleet utilization</h2>
          <table className="w-full">
            <thead><tr><th className="th">Vehicle</th><th className="th">Category</th><th className="th">Booked days</th><th className="th">Bookings</th></tr></thead>
            <tbody>
              {data.utilization.map((r: any) => (
                <tr key={r.vehicle_id} className="border-t border-gray-100">
                  <td className="td">{r.model} <span className="text-xs text-gray-400">{r.reg_no}</span></td>
                  <td className="td">{r.category}</td>
                  <td className="td">{r.booked_days}</td>
                  <td className="td">{r.bookings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card overflow-x-auto">
          <h2 className="mb-3 font-semibold">Revenue per category{data.period ? " (period)" : ""}</h2>
          <table className="w-full">
            <thead><tr><th className="th">Category</th><th className="th">Bills</th><th className="th">Revenue</th></tr></thead>
            <tbody>
              {data.revenue.map((r: any) => (
                <tr key={r.category_id} className="border-t border-gray-100">
                  <td className="td">{r.category}</td>
                  <td className="td">{r.bills}</td>
                  <td className="td font-medium">{money(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function ManageReports() {
  return <Guard roles={["fleet_manager", "administrator"]}><Inner /></Guard>;
}
