import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({ meta: [{ title: "Reports — Vroom Admin" }] }),
  component: () => <RequireRole need="admin"><AdminReports /></RequireRole>,
});

type BranchAgg = { branch: string; outstandingCount: number; outstandingTotal: number; activeRentals: number; maintenanceCost: number };

function AdminReports() {
  const [bills, setBills] = useState<any[]>([]);
  const [rentals, setRentals] = useState<any[]>([]);
  const [maint, setMaint] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("bills").select("total_amount,payment_status,rentals(reservations(branches!reservations_pickup_branch_id_fkey(branch_name)))").neq("payment_status", "paid"),
      supabase.from("rentals").select("rental_id,rental_status,reservations(branches!reservations_pickup_branch_id_fkey(branch_name))").eq("rental_status", "active"),
      supabase.from("maintenance").select("cost,status,vehicles(branches(branch_name))"),
    ]).then(([b, r, m]) => { setBills(b.data ?? []); setRentals(r.data ?? []); setMaint(m.data ?? []); setLoading(false); });
  }, []);

  const rows = useMemo(() => {
    const map: Record<string, BranchAgg> = {};
    const get = (name: string) => (map[name] ??= { branch: name, outstandingCount: 0, outstandingTotal: 0, activeRentals: 0, maintenanceCost: 0 });
    for (const b of bills) {
      const name = b.rentals?.reservations?.branches?.branch_name ?? "Unknown";
      const g = get(name); g.outstandingCount += 1; g.outstandingTotal += Number(b.total_amount) || 0;
    }
    for (const r of rentals) {
      const name = r.reservations?.branches?.branch_name ?? "Unknown";
      get(name).activeRentals += 1;
    }
    for (const m of maint) {
      const name = m.vehicles?.branches?.branch_name ?? "Unknown";
      get(name).maintenanceCost += Number(m.cost) || 0;
    }
    return Object.values(map).sort((a, b) => b.outstandingTotal - a.outstandingTotal);
  }, [bills, rentals, maint]);

  const totalOutstanding = rows.reduce((s, r) => s + r.outstandingTotal, 0);
  const totalActive = rows.reduce((s, r) => s + r.activeRentals, 0);
  const money = (n: number) => `₹${n.toFixed(2)}`;

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/admin" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Admin</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Operations report</h1>

      {loading ? <Skeleton className="h-64 w-full rounded-lg" /> : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Stat label="Outstanding" value={money(totalOutstanding)} />
            <Stat label="Active rentals" value={String(totalActive)} />
            <Stat label="Branches" value={String(rows.length)} />
          </div>

          <section className="border border-border rounded-lg overflow-hidden">
            <div className="grid grid-cols-4 gap-2 px-5 py-3 text-xs font-medium text-muted-foreground bg-secondary/50">
              <span>Branch</span><span className="text-right">Unpaid bills</span><span className="text-right">Active rentals</span><span className="text-right">Maintenance ₹</span>
            </div>
            {rows.length === 0 && <p className="text-sm text-muted-foreground px-5 py-6">No data yet.</p>}
            {rows.map((r) => (
              <div key={r.branch} className="grid grid-cols-4 gap-2 px-5 py-3 text-sm border-t border-border">
                <span className="font-medium">{r.branch}</span>
                <span className="text-right">{r.outstandingCount} · {money(r.outstandingTotal)}</span>
                <span className="text-right">{r.activeRentals}</span>
                <span className="text-right">{money(r.maintenanceCost)}</span>
              </div>
            ))}
          </section>
          <p className="text-xs text-muted-foreground mt-3">Outstanding = unpaid bills by pickup branch · Maintenance = recorded job costs by vehicle's branch.</p>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border rounded-lg p-5">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}
