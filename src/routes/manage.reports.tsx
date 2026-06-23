import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/manage/reports")({
  head: () => ({ meta: [{ title: "Reports — Vroom Fleet" }] }),
  component: () => <RequireRole need="staff"><Reports /></RequireRole>,
});

const DAY = 86400000;
const fmt = (d: Date) => d.toISOString().slice(0, 10);

function Reports() {
  const today = new Date();
  const [from, setFrom] = useState(fmt(new Date(today.getTime() - 30 * DAY)));
  const [to, setTo] = useState(fmt(today));
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fromIso = `${from}T00:00:00`;
    const toIso = `${to}T23:59:59`;
    Promise.all([
      supabase.from("vehicles").select("vehicle_id,category_id,vehicle_categories(category_name)"),
      supabase.from("reservations").select("vehicle_id,start_date,end_date,status").in("status", ["confirmed", "active", "completed"]).lte("start_date", toIso).gte("end_date", fromIso),
      supabase.from("bills").select("total_amount,billed_at,vehicles(category_id,vehicle_categories(category_name))").gte("billed_at", fromIso).lte("billed_at", toIso),
    ]).then(([v, r, b]) => { setVehicles(v.data ?? []); setReservations(r.data ?? []); setBills(b.data ?? []); setLoading(false); });
  }, [from, to]);

  const periodDays = Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / DAY) + 1);

  const utilization = useMemo(() => {
    const fromT = new Date(from).getTime();
    const toT = new Date(to).getTime() + DAY; // inclusive end
    // booked days per vehicle (clamped to period)
    const bookedByVehicle: Record<string, number> = {};
    for (const r of reservations) {
      const s = Math.max(new Date(r.start_date).getTime(), fromT);
      const e = Math.min(new Date(r.end_date).getTime(), toT);
      if (e > s) bookedByVehicle[r.vehicle_id] = (bookedByVehicle[r.vehicle_id] ?? 0) + (e - s) / DAY;
    }
    const byCat: Record<string, { vehicles: number; booked: number }> = {};
    for (const v of vehicles) {
      const cat = v.vehicle_categories?.category_name ?? "Uncategorized";
      byCat[cat] ??= { vehicles: 0, booked: 0 };
      byCat[cat].vehicles += 1;
      byCat[cat].booked += bookedByVehicle[v.vehicle_id] ?? 0;
    }
    return Object.entries(byCat).map(([cat, d]) => ({
      cat, vehicles: d.vehicles, booked: Math.round(d.booked),
      available: d.vehicles * periodDays,
      pct: d.vehicles ? Math.min(100, Math.round((d.booked / (d.vehicles * periodDays)) * 100)) : 0,
    })).sort((a, b) => b.pct - a.pct);
  }, [vehicles, reservations, from, to, periodDays]);

  const revenue = useMemo(() => {
    const byCat: Record<string, { total: number; count: number }> = {};
    for (const b of bills) {
      const cat = b.vehicles?.vehicle_categories?.category_name ?? "Uncategorized";
      byCat[cat] ??= { total: 0, count: 0 };
      byCat[cat].total += Number(b.total_amount) || 0;
      byCat[cat].count += 1;
    }
    return Object.entries(byCat).map(([cat, d]) => ({ cat, ...d })).sort((a, b) => b.total - a.total);
  }, [bills]);

  const totalRevenue = revenue.reduce((s, r) => s + r.total, 0);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/manage" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Fleet</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Reports</h1>

      <div className="flex gap-4 items-end mb-8">
        <div><Label className="text-xs text-muted-foreground">From</Label><Input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} /></div>
        <div><Label className="text-xs text-muted-foreground">To</Label><Input type="date" value={to} onChange={(e)=>setTo(e.target.value)} /></div>
        <div className="text-sm text-muted-foreground pb-2">{periodDays} day period</div>
      </div>

      {loading ? <Skeleton className="h-64 w-full rounded-lg" /> : (
        <>
          {/* Utilization */}
          <section className="border border-border rounded-lg p-6 mb-6">
            <h2 className="font-semibold mb-4">Fleet utilization by category</h2>
            <div className="space-y-3">
              {utilization.length === 0 && <p className="text-sm text-muted-foreground">No vehicles.</p>}
              {utilization.map((u) => (
                <div key={u.cat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{u.cat} <span className="text-muted-foreground text-xs">· {u.vehicles} vehicle(s)</span></span>
                    <span className="text-muted-foreground">{u.booked}/{u.available} days · <span className="text-foreground font-medium">{u.pct}%</span></span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${u.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Revenue */}
          <section className="border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Revenue per category</h2>
              <span className="text-sm">Total: <span className="font-semibold">₹{totalRevenue.toFixed(2)}</span></span>
            </div>
            <div className="space-y-2">
              {revenue.length === 0 && <p className="text-sm text-muted-foreground">No bills in this period.</p>}
              {revenue.map((r) => (
                <div key={r.cat} className="flex justify-between text-sm border-b border-border last:border-0 py-2">
                  <span className="font-medium">{r.cat} <span className="text-muted-foreground text-xs">· {r.count} bill(s)</span></span>
                  <span className="font-semibold">₹{r.total.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
