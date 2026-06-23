import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { useStaffProfile } from "@/hooks/use-staff-profile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, BadgeCheck, Clock } from "lucide-react";

export const Route = createFileRoute("/staff/reservations")({
  head: () => ({ meta: [{ title: "Reservations — Vroom Staff" }] }),
  component: () => <RequireRole need="staff"><StaffReservations /></RequireRole>,
});

type Resv = {
  reservation_id: string; status: string; start_date: string; end_date: string; price: number; customer_id: string;
  vehicles: { model: string; reg_no: string; vehicle_categories: { licence_class_required: string | null } | null } | null;
  customers: { name: string; email: string } | null;
};
type Licence = { licence_id: string; customer_id: string; category: string | null; is_verified: boolean; issuing_state: string | null };

function StaffReservations() {
  const { branchId, loading: staffLoading } = useStaffProfile();
  const [rows, setRows] = useState<Resv[]>([]);
  const [licences, setLicences] = useState<Licence[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    let q = supabase.from("reservations")
      .select("reservation_id,status,start_date,end_date,price,customer_id,vehicles(model,reg_no,vehicle_categories(licence_class_required)),customers(name,email)")
      .in("status", ["pending", "confirmed"]).order("created_at", { ascending: false });
    if (branchId) q = q.eq("pickup_branch_id", branchId);
    q.then(async ({ data }) => {
      const list = (data as any as Resv[]) ?? [];
      setRows(list);
      const ids = Array.from(new Set(list.map((r) => r.customer_id)));
      if (ids.length) {
        const { data: lic } = await supabase.from("driving_licences")
          .select("licence_id,customer_id,category,is_verified,issuing_state").in("customer_id", ids);
        setLicences((lic as Licence[]) ?? []);
      } else setLicences([]);
      setLoading(false);
    });
  };
  useEffect(() => { if (!staffLoading) load(); }, [branchId, staffLoading]);

  const verify = async (licence_id: string) => {
    const { error } = await supabase.from("driving_licences").update({ is_verified: true }).eq("licence_id", licence_id);
    if (error) return toast.error(error.message);
    toast.success("Licence verified");
    load();
  };

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("reservations").update({ status }).eq("reservation_id", id);
    if (error) return toast.error(error.message);
    toast.success(status === "confirmed" ? "Reservation confirmed" : "Reservation cancelled");
    load();
  };

  if (staffLoading || loading) {
    return <div className="mx-auto max-w-4xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-48" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-lg" />)}</div>;
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/staff" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Staff dashboard</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Reservations</h1>

      {rows.length === 0 && <p className="text-sm text-muted-foreground">No pending or confirmed reservations.</p>}
      <div className="space-y-4">
        {rows.map((r) => {
          const reqClass = r.vehicles?.vehicle_categories?.licence_class_required ?? null;
          const custLic = licences.filter((l) => l.customer_id === r.customer_id);
          const hasValid = custLic.some((l) => l.is_verified && (!reqClass || l.category === reqClass));
          return (
            <div key={r.reservation_id} className="border border-border rounded-lg p-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="font-medium">{r.vehicles?.model} <span className="text-muted-foreground text-sm">({r.vehicles?.reg_no})</span></div>
                  <div className="text-xs text-muted-foreground">{r.customers?.name} · {r.customers?.email}</div>
                  <div className="text-xs text-muted-foreground">{new Date(r.start_date).toLocaleString()} → {new Date(r.end_date).toLocaleString()}</div>
                  {reqClass && <div className="text-xs text-muted-foreground mt-1">Requires Class <span className="font-medium">{reqClass}</span> licence</div>}
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">{r.status}</span>
              </div>

              {/* Licences */}
              <div className="border-t border-border pt-3 mb-3">
                <div className="text-xs font-medium text-muted-foreground mb-2">Driving licences</div>
                {custLic.length === 0 ? <p className="text-xs text-muted-foreground">No licences on file.</p> : (
                  <div className="space-y-1.5">
                    {custLic.map((l) => (
                      <div key={l.licence_id} className="flex items-center justify-between text-sm">
                        <span>Class {l.category ?? "—"} <span className="text-muted-foreground text-xs">({l.issuing_state || "—"})</span></span>
                        {l.is_verified ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600"><BadgeCheck className="h-4 w-4" /> Verified</span>
                        ) : (
                          <Button size="sm" variant="outline" className="h-7" onClick={() => verify(l.licence_id)}><Clock className="h-3.5 w-3.5 mr-1" />Verify</Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs">
                  {hasValid ? <span className="text-emerald-600">Licence OK</span> : <span className="text-amber-600">No verified matching licence</span>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setStatus(r.reservation_id, "cancelled")}>Cancel</Button>
                  {r.status === "pending" && <Button size="sm" onClick={() => setStatus(r.reservation_id, "confirmed")}>Confirm</Button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
