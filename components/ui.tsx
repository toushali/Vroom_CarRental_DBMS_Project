import Link from "next/link";
import { useUser } from "@/lib/useUser";
import type { Role } from "@/lib/auth";

/** Colored status pill. */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    available: "bg-green-100 text-green-800",
    confirmed: "bg-green-100 text-green-800",
    paid: "bg-green-100 text-green-800",
    completed: "bg-gray-100 text-gray-700",
    returned: "bg-gray-100 text-gray-700",
    pending: "bg-amber-100 text-amber-800",
    active: "bg-blue-100 text-blue-800",
    reserved: "bg-blue-100 text-blue-800",
    rented: "bg-blue-100 text-blue-800",
    unpaid: "bg-red-100 text-red-800",
    cancelled: "bg-red-100 text-red-700",
    overdue: "bg-red-100 text-red-800",
    under_maintenance: "bg-orange-100 text-orange-800",
    out_of_service: "bg-red-100 text-red-800",
    scheduled: "bg-amber-100 text-amber-800",
  };
  return (
    <span className={`badge ${map[status] ?? "bg-gray-100 text-gray-700"}`}>
      {String(status).replace(/_/g, " ")}
    </span>
  );
}

/** Client-side role guard for back-office pages. */
export function Guard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user, loading } = useUser();
  if (loading) return <p className="text-sm text-gray-500">Loading…</p>;
  if (!user) {
    return (
      <div className="card text-center">
        <p className="text-sm text-gray-600">Please sign in to continue.</p>
        <Link href="/login" className="btn-primary mt-3 inline-flex">Sign in</Link>
      </div>
    );
  }
  if (!roles.includes(user.role)) {
    return <div className="card text-sm text-red-700">You do not have access to this area.</div>;
  }
  return <>{children}</>;
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
