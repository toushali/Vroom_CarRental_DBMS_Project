import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Building2, Users, ShieldCheck, BarChart3, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin — Vroom" }] }),
  component: AdminHome,
});

function AdminHome() {
  const { user, isAdmin, loading, refreshRoles } = useAuth();
  const [bootstrapping, setBootstrapping] = useState(false);

  const becomeAdmin = async () => {
    setBootstrapping(true);
    const { error } = await supabase.rpc("bootstrap_first_admin");
    setBootstrapping(false);
    if (error) return toast.error(error.message);
    await refreshRoles();
    toast.success("You are now an administrator");
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-6 py-10 space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-40 w-full rounded-lg" /></div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <p className="text-muted-foreground mb-4">Sign in to access the admin area.</p>
        <Link to="/auth"><Button>Sign in</Button></Link>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center fade-up">
        <ShieldCheck className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
        <h1 className="text-xl font-semibold tracking-tight mb-1">Admin setup</h1>
        <p className="text-sm text-muted-foreground mb-6">
          You're not an administrator yet. If this is a fresh system with no admin,
          you can claim the first administrator account.
        </p>
        <Button onClick={becomeAdmin} disabled={bootstrapping}>
          {bootstrapping ? "Setting up..." : "Become the first admin"}
        </Button>
        <p className="text-xs text-muted-foreground mt-3">If an admin already exists, ask them to grant you access.</p>
      </div>
    );
  }

  const cards = [
    { to: "/admin/branches" as const, icon: Building2, t: "Branches", d: "Create and manage rental branches across cities." },
    { to: "/admin/staff" as const, icon: Users, t: "Staff & roles", d: "Assign staff/admin roles and manage staff profiles." },
    { to: "/admin/reports" as const, icon: BarChart3, t: "Operations report", d: "Outstanding bills, active rentals, and maintenance cost per branch." },
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 fade-up">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Administration</h1>
      <p className="text-sm text-muted-foreground mb-8">System-wide configuration and access control.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="border border-border rounded-lg p-6 hover:border-foreground/20 hover:shadow-sm transition-all group">
            <div className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-secondary mb-4"><c.icon className="h-5 w-5" /></div>
            <h2 className="font-semibold mb-1 flex items-center gap-1">{c.t} <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" /></h2>
            <p className="text-sm text-muted-foreground">{c.d}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
