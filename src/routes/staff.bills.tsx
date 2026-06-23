import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { useStaffProfile } from "@/hooks/use-staff-profile";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/staff/bills")({
  head: () => ({ meta: [{ title: "Bills — Vroom Staff" }] }),
  component: () => <RequireRole need="staff"><Bills /></RequireRole>,
});

function Bills() {
  const { branchId, loading: staffLoading } = useStaffProfile();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<Record<string, string>>({});

  const load = () => {
    setLoading(true);
    supabase.from("bills")
      .select("*,vehicles(model,reg_no),rentals(reservation_id,reservations(pickup_branch_id,customers(name)))")
      .order("billed_at", { ascending: false })
      .then(({ data }) => {
        let list = (data as any[]) ?? [];
        if (branchId) list = list.filter((b) => b.rentals?.reservations?.pickup_branch_id === branchId);
        setRows(list);
        setLoading(false);
      });
  };
  useEffect(() => { if (!staffLoading) load(); }, [branchId, staffLoading]);

  const markPaid = async (billId: string) => {
    const method = methods[billId] || "cash";
    const { error } = await supabase.from("bills").update({ payment_status: "paid", payment_method: method }).eq("bill_id", billId);
    if (error) return toast.error(error.message);
    toast.success("Marked paid");
    load();
  };

  const money = (n: number) => `₹${Number(n ?? 0).toFixed(2)}`;

  if (staffLoading || loading) {
    return <div className="mx-auto max-w-4xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-40" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}</div>;
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/staff" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Staff dashboard</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Bills</h1>

      {rows.length === 0 && <p className="text-sm text-muted-foreground">No bills yet.</p>}
      <div className="space-y-3">
        {rows.map((b) => (
          <div key={b.bill_id} className="border border-border rounded-lg p-5">
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-medium">{b.vehicles?.model} <span className="text-muted-foreground text-sm">({b.vehicles?.reg_no})</span></div>
                <div className="text-xs text-muted-foreground">{b.rentals?.reservations?.customers?.name ?? "—"} · {new Date(b.billed_at).toLocaleString()}</div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${b.payment_status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {b.payment_status}{b.payment_method ? ` · ${b.payment_method}` : ""}
              </span>
            </div>
            <div className="flex items-end justify-between mt-3">
              <div className="text-xs text-muted-foreground">
                Duration {money(b.duration_charges)} · Extra-km {money(b.extra_km_charges)} · Fuel {money(b.fuel_charges)} · Damage {money(b.damage_charges)} · Tax {money(b.tax_amount)}
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold">{money(b.total_amount)}</div>
              </div>
            </div>
            {b.payment_status !== "paid" && (
              <div className="flex items-center justify-end gap-2 mt-3 border-t border-border pt-3">
                <Select value={methods[b.bill_id] ?? "cash"} onValueChange={(v) => setMethods((m) => ({ ...m, [b.bill_id]: v }))}>
                  <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={() => markPaid(b.bill_id)}>Mark paid</Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
