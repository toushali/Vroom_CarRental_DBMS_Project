import Link from "next/link";
import { Guard, PageTitle } from "@/components/ui";

function Inner() {
  const cards = [
    { href: "/admin/branches", title: "Branches", body: "Create and manage rental branches (FR-8.1)." },
    { href: "/admin/staff", title: "Staff & roles", body: "Create staff accounts, assign roles, activate/deactivate (FR-8.2)." },
    { href: "/admin/customers", title: "Customers", body: "View registered customers, licence status, suspend/reactivate (FR-1.4)." },
    { href: "/admin/reports", title: "Operations report", body: "Outstanding bills, active rentals, maintenance cost (FR-9.3)." },
    { href: "/manage/vehicles", title: "Fleet", body: "Vehicles, categories, availability and reports." },
  ];
  return (
    <div>
      <PageTitle title="Administration" subtitle="System-wide configuration and access control." />
      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card transition hover:shadow-md">
            <h2 className="font-semibold">{c.title}</h2>
            <p className="mt-1 text-sm text-gray-600">{c.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Admin() {
  return <Guard roles={["administrator"]}><Inner /></Guard>;
}
