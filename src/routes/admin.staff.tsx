import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireRole } from "@/components/require-role";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/admin/staff")({
  head: () => ({ meta: [{ title: "Staff & roles — Vroom Admin" }] }),
  component: () => <RequireRole need="admin"><StaffAdmin /></RequireRole>,
});

type StaffRow = { staff_id: string; staff_name: string; email: string; role: string; branch_id: string | null; is_active: boolean };
type Customer = { customer_id: string; name: string; email: string };
type Branch = { branch_id: string; branch_name: string };

function StaffAdmin() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const [cust, setCust] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [branch, setBranch] = useState("");
  const [granting, setGranting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      supabase.from("staff").select("staff_id,staff_name,email,role,branch_id,is_active").order("staff_name"),
      supabase.from("customers").select("customer_id,name,email").order("name"),
      supabase.from("branches").select("branch_id,branch_name").eq("is_active", true).order("branch_name"),
    ]).then(([s, c, b]) => {
      setStaff((s.data as StaffRow[]) ?? []);
      setCustomers((c.data as Customer[]) ?? []);
      setBranches((b.data as Branch[]) ?? []);
      setLoading(false);
    });
  };
  useEffect(load, []);

  const branchName = (id: string | null) => branches.find((b) => b.branch_id === id)?.branch_name ?? "—";

  const grant = async () => {
    if (!cust) return toast.error("Select a user");
    if (role === "staff" && !branch) return toast.error("Select a branch for staff");
    const c = customers.find((x) => x.customer_id === cust);
    if (!c) return;
    setGranting(true);
    const { error: rErr } = await supabase.rpc("set_user_role", { _grant: true, _role: role, _user_id: cust });
    if (rErr) { setGranting(false); return toast.error(rErr.message); }
    const { error: sErr } = await supabase.from("staff").upsert({
      staff_id: cust, staff_name: c.name, email: c.email,
      role, branch_id: branch || null, is_active: true,
    }, { onConflict: "staff_id" });
    setGranting(false);
    if (sErr) return toast.error(sErr.message);
    toast.success(`Granted ${role} access to ${c.name}`);
    setCust(""); setBranch(""); setRole("staff"); load();
  };

  const changeBranch = async (s: StaffRow, branchId: string) => {
    const { error } = await supabase.from("staff").update({ branch_id: branchId }).eq("staff_id", s.staff_id);
    if (error) return toast.error(error.message);
    load();
  };

  const toggleActive = async (s: StaffRow) => {
    const { error } = await supabase.from("staff").update({ is_active: !s.is_active }).eq("staff_id", s.staff_id);
    if (error) return toast.error(error.message);
    load();
  };

  const revoke = async (s: StaffRow) => {
    const appRole = s.role === "admin" ? "admin" : "staff";
    const { error } = await supabase.rpc("set_user_role", { _grant: false, _role: appRole, _user_id: s.staff_id });
    if (error) return toast.error(error.message);
    await supabase.from("staff").update({ is_active: false }).eq("staff_id", s.staff_id);
    toast.success("Access revoked");
    load();
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 fade-up">
      <Link to="/admin" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft className="h-4 w-4 mr-1" /> Admin</Link>
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Staff &amp; roles</h1>

      {/* Grant access */}
      <section className="border border-border rounded-lg p-6 mb-8">
        <h2 className="font-semibold mb-1">Grant staff access</h2>
        <p className="text-sm text-muted-foreground mb-4">Promote a registered user to staff or admin. Staff are assigned to a branch.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>User</Label>
            <Select value={cust} onValueChange={setCust}>
              <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
              <SelectContent>{customers.map((c) => <SelectItem key={c.customer_id} value={c.customer_id}>{c.name} · {c.email}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as "staff" | "admin")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="staff">Staff</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent>
            </Select>
          </div>
          <div>
            <Label>Branch {role === "admin" && <span className="text-muted-foreground">(optional)</span>}</Label>
            <Select value={branch} onValueChange={setBranch}>
              <SelectTrigger><SelectValue placeholder="Select branch" /></SelectTrigger>
              <SelectContent>{branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={grant} disabled={granting}>{granting ? "Granting..." : "Grant access"}</Button>
        </div>
      </section>

      {/* Staff list */}
      <h2 className="font-semibold mb-3">Current staff</h2>
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
      ) : (
        <div className="space-y-3">
          {staff.length === 0 && <p className="text-sm text-muted-foreground">No staff yet.</p>}
          {staff.map((s) => (
            <div key={s.staff_id} className="flex flex-wrap items-center justify-between gap-3 border border-border rounded-lg px-5 py-4">
              <div>
                <div className="font-medium flex items-center gap-2">{s.staff_name}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">{s.role}</span>
                  {!s.is_active && <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">inactive</span>}
                </div>
                <div className="text-xs text-muted-foreground">{s.email} · {branchName(s.branch_id)}</div>
              </div>
              <div className="flex items-center gap-2">
                <Select value={s.branch_id ?? ""} onValueChange={(v) => changeBranch(s, v)}>
                  <SelectTrigger className="w-40 h-9"><SelectValue placeholder="Branch" /></SelectTrigger>
                  <SelectContent>{branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}</SelectContent>
                </Select>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(s)}>{s.is_active ? "Deactivate" : "Activate"}</Button>
                <Button size="sm" variant="outline" onClick={() => revoke(s)}>Revoke</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
