import { Link, useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type Role } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

// Role-aware navigation config (F5).
// Each item lists which roles may see it. As back-office routes are built in
// later phases, add their entries here (e.g. { to: "/staff", label: "Staff",
// roles: ["staff", "admin"] }). Only routes that currently exist are listed so
// the nav never points at a 404.
// `to` is constrained to existing routes so the nav can never point at a 404
// and stays type-checked against the router. Extend this union as routes land.
type LinkTo = "/vehicles" | "/bookings" | "/account" | "/staff" | "/manage" | "/admin";
type NavItem = { to: LinkTo; label: string; roles: ("guest" | Role)[] };

const NAV_ITEMS: NavItem[] = [
  { to: "/vehicles", label: "Vehicles", roles: ["guest", "customer", "staff", "admin"] },
  { to: "/bookings", label: "My bookings", roles: ["customer", "staff", "admin"] },
  { to: "/account", label: "Account", roles: ["customer", "staff", "admin"] },
  { to: "/staff", label: "Staff", roles: ["staff", "admin"] },
  { to: "/manage", label: "Fleet", roles: ["staff", "admin"] },
  { to: "/admin", label: "Admin", roles: ["admin"] },
];

function primaryRole(roles: Role[], signedIn: boolean): "guest" | Role {
  if (!signedIn) return "guest";
  if (roles.includes("admin")) return "admin";
  if (roles.includes("staff")) return "staff";
  return "customer";
}

export function SiteHeader() {
  const { user, roles } = useAuth();
  const router = useRouter();
  const role = primaryRole(roles, !!user);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <header className="border-b border-border bg-background sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
        <Link to="/" className="font-display font-semibold text-lg tracking-tight">
          Vroom<span className="text-muted-foreground">.</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-3 py-1.5 rounded hover:bg-accent"
              activeProps={{ className: "px-3 py-1.5 rounded bg-accent" }}
            >
              {item.label}
            </Link>
          ))}
          {(role === "staff" || role === "admin") && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded bg-secondary uppercase tracking-wide text-muted-foreground">
              {role}
            </span>
          )}
          {user ? (
            <Button size="sm" onClick={signOut} className="ml-2 rounded-full bg-black text-white hover:bg-black/85">Sign out</Button>
          ) : (
            <Link to="/auth" className="ml-2"><Button size="sm" className="rounded-full bg-black text-white hover:bg-black/85">Sign in</Button></Link>
          )}
        </nav>
      </div>
    </header>
  );
}
