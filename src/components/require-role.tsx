import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Lock } from "lucide-react";

/**
 * Gates back-office pages by role. `need="staff"` allows staff OR admin;
 * `need="admin"` allows admin only. Shows a sign-in prompt or an access
 * notice (with a pointer to /admin where the first admin can be bootstrapped).
 */
export function RequireRole({ need, children }: { need: "staff" | "admin"; children: ReactNode }) {
  const { user, roles, isStaff, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
        <p className="text-muted-foreground mb-4">Please sign in to access this area.</p>
        <Link to="/auth"><Button>Sign in</Button></Link>
      </div>
    );
  }

  const ok = need === "admin" ? roles.includes("admin") : isStaff;
  if (!ok) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
        <h1 className="text-lg font-semibold mb-1">{need === "admin" ? "Admin" : "Staff"} access required</h1>
        <p className="text-sm text-muted-foreground mb-4">
          Your account doesn't have {need} permissions. An administrator can grant access from the admin area.
        </p>
        <Link to="/admin"><Button variant="outline">Go to admin</Button></Link>
      </div>
    );
  }

  return <>{children}</>;
}
