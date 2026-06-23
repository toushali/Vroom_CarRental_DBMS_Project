import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";

export const Route = createFileRoute("/bookings/")({
  head: () => ({ meta: [{ title: "My bookings — Vroom" }] }),
  component: BookingsPage,
});

function statusClass(status: string) {
  const s = status.toLowerCase();
  if (s === "cancelled") return "bg-destructive/10 text-destructive";
  if (s === "confirmed" || s === "completed") return "bg-emerald-100 text-emerald-700";
  return "bg-secondary text-secondary-foreground";
}

function BookingsPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);

  const load = () => {
    if (!user) { setFetching(false); return; }
    setFetching(true);
    supabase.from("reservations")
      .select("*,vehicles(model,reg_no),pickup:branches!reservations_pickup_branch_id_fkey(branch_name),dropoff:branches!reservations_dropoff_branch_id_fkey(branch_name)")
      .eq("customer_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error }) => { if (error) toast.error(error.message); setRows(data ?? []); setFetching(false); });
  };
  useEffect(load, [user]);

  if (loading || (user && fetching)) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-10 space-y-3">
        <Skeleton className="h-8 w-40 mb-3" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center">
        <p className="text-muted-foreground mb-4">Sign in to view your bookings.</p>
        <Link to="/auth"><Button>Sign in</Button></Link>
      </div>
    );
  }

  const cancel = async (id: string) => {
    const { error } = await supabase.from("reservations").update({ status: "cancelled" }).eq("reservation_id", id);
    if (error) toast.error(error.message); else { toast.success("Cancelled"); load(); }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <h1 className="text-2xl font-semibold tracking-tight mb-6">My bookings</h1>
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No reservations yet. <Link to="/vehicles" className="underline">Browse vehicles</Link>.</p>
      )}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.reservation_id} className="border border-border rounded-lg p-5 hover:border-foreground/20 transition-colors">
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-medium">{r.vehicles?.model} <span className="text-muted-foreground text-sm">({r.vehicles?.reg_no})</span></div>
                <div className="text-xs text-muted-foreground">{new Date(r.start_date).toLocaleString()} → {new Date(r.end_date).toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">{r.pickup?.branch_name} → {r.dropoff?.branch_name}</div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusClass(r.status)}`}>{r.status}</span>
            </div>
            <div className="flex items-center justify-between mt-3">
              <div className="text-sm"><span className="font-semibold">₹{Number(r.price).toFixed(2)}</span></div>
              <div className="flex items-center gap-2">
                {r.status === "pending" && <Button size="sm" variant="outline" onClick={() => cancel(r.reservation_id)}>Cancel</Button>}
                <Link to="/bookings/$id" params={{ id: r.reservation_id }}>
                  <Button size="sm" variant="ghost">Details <ChevronRight className="h-4 w-4 ml-1" /></Button>
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
