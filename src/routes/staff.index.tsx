import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { useStaffProfile } from "@/hooks/use-staff-profile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList, Receipt, KeyRound, CornerDownLeft } from "lucide-react";

export const Route = createFileRoute("/staff/")({
  head: () => ({ meta: [{ title: "Staff — Vroom" }] }),
  component: () => <RequireRole need="staff"><StaffDashboard /></RequireRole>,
});

type Resv = {
  reservation_id: string; status: string; start_date: string; end_date: string;
  vehicles: { model: string; reg_no: string } | null; customers: { name: string } | null;
};

function StaffDashboard() {
  const { branchId, loading: staffLoading, staff } = useStaffProfile();
  const [rows, setRows] = useState<Resv[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (staffLoading) return;
    let q = supabase.from("reservations")
      .select("reservation_id,status,start_date,end_date,vehicles(model,reg_no),customers(name)")
      .in("status", ["pending", "confirmed", "active"]).order("start_date");
    if (branchId) q = q.eq("pickup_branch_id", branchId);
    q.then(({ data }) => { setRows((data as any) ?? []); setLoading(false); });
  }, [branchId, staffLoading]);

  const pending = rows.filter((r) => r.status === "pending");
  const awaiting = rows.filter((r) => r.status === "confirmed");
  const active = rows.filter((r) => r.status === "active");

  if (staffLoading || loading) {
    return <div className="mx-auto max-w-5xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-24 w-full rounded-lg" /><Skeleton className="h-40 w-full rounded-lg" /></div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 fade-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Staff dashboard</h1>
          <p className="text-sm text-muted-foreground">{branchId ? "Your branch" : "All branches"}{staff ? ` · ${staff.staff_name}` : ""}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/staff/reservations"><Button variant="outline"><ClipboardList className="h-4 w-4 mr-1" />Reservations</Button></Link>
          <Link to="/staff/bills"><Button variant="outline"><Receipt className="h-4 w-4 mr-1" />Bills</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[{ n: pending.length, l: "Needs confirmation" }, { n: awaiting.length, l: "Awaiting pickup" }, { n: active.length, l: "Active rentals" }].map((s) => (
          <div key={s.l} className="border border-border rounded-lg p-5">
            <div className="text-3xl font-semibold">{s.n}</div>
            <div className="text-sm text-muted-foreground">{s.l}</div>
          </div>
        ))}
      </div>

      <Section title="Awaiting pickup" empty="Nothing to pick up." rows={awaiting}
        action={(r) => <Link to="/staff/pickup/$id" params={{ id: r.reservation_id }}><Button size="sm"><KeyRound className="h-4 w-4 mr-1" />Pick up</Button></Link>} />

      <Section title="Active rentals" empty="No active rentals." rows={active}
        action={(r) => <Link to="/staff/return/$id" params={{ id: r.reservation_id }}><Button size="sm" variant="outline"><CornerDownLeft className="h-4 w-4 mr-1" />Return</Button></Link>} />
    </div>
  );
}

function Section({ title, rows, empty, action }: { title: string; rows: Resv[]; empty: string; action: (r: Resv) => React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="font-semibold mb-3">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.reservation_id} className="flex items-center justify-between border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium">{r.vehicles?.model} <span className="text-muted-foreground text-sm">({r.vehicles?.reg_no})</span></div>
                <div className="text-xs text-muted-foreground">{r.customers?.name} · {new Date(r.start_date).toLocaleDateString()} → {new Date(r.end_date).toLocaleDateString()}</div>
              </div>
              {action(r)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
