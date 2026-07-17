import Link from "next/link";
import { useRouter } from "next/router";
import { useUser } from "@/lib/useUser";
import { ROLE_LABELS } from "@/lib/format";
import type { Role } from "@/lib/auth";

type NavItem = { href: string; label: string; roles: Role[] | "all" | "guest" };

const NAV: NavItem[] = [
  { href: "/vehicles", label: "Vehicles", roles: "all" },
  { href: "/bookings", label: "My Bookings", roles: ["customer"] },
  { href: "/account", label: "Account", roles: ["customer"] },
  { href: "/staff", label: "Staff", roles: ["branch_staff", "administrator"] },
  { href: "/manage/vehicles", label: "Fleet", roles: ["fleet_manager", "administrator"] },
  { href: "/maintenance", label: "Maintenance", roles: ["maintenance_technician", "fleet_manager", "administrator"] },
  { href: "/admin", label: "Admin", roles: ["administrator"] },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, loading, refresh } = useUser();
  const router = useRouter();

  const canSee = (item: NavItem) => {
    if (item.roles === "all") return true;
    if (item.roles === "guest") return !user;
    if (!user) return false;
    return (item.roles as Role[]).includes(user.role);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/");
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
          <Link href="/" className="text-xl font-bold tracking-tight text-brand">
            Vroom
          </Link>
          <nav className="flex flex-1 items-center gap-1">
            {NAV.filter(canSee).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  router.pathname.startsWith(item.href)
                    ? "bg-gray-100 text-gray-900"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {loading ? null : user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-gray-500 sm:inline">
                {user.name} · {ROLE_LABELS[user.role]}
              </span>
              <button onClick={logout} className="btn-outline">
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-outline">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary">
                Register
              </Link>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      <footer className="mx-auto max-w-6xl px-6 py-10 text-center text-xs text-gray-400">
        Vroom · Vehicle Rental Service Management System · DBMS Course Project
      </footer>
    </div>
  );
}
