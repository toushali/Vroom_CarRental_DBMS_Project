import { createFileRoute, Link } from "@tanstack/react-router";
import { RequireRole } from "@/components/require-role";
import { Car, Tags, CalendarOff, BarChart3, Wrench, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/manage/")({
  head: () => ({ meta: [{ title: "Fleet — Vroom" }] }),
  component: () => <RequireRole need="staff"><ManageHome /></RequireRole>,
});

function ManageHome() {
  const cards = [
    { to: "/manage/vehicles" as const, icon: Car, t: "Vehicles", d: "Add, edit, and set status for the fleet." },
    { to: "/manage/categories" as const, icon: Tags, t: "Categories", d: "Define classes, rates, and licence requirements." },
    { to: "/manage/availability" as const, icon: CalendarOff, t: "Availability", d: "Block vehicles for maintenance or hold windows." },
    { to: "/maintenance" as const, icon: Wrench, t: "Maintenance", d: "Schedule jobs, take vehicles out of service, close them." },
    { to: "/manage/reports" as const, icon: BarChart3, t: "Reports", d: "Fleet utilization and revenue per category." },
  ];
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 fade-up">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Fleet management</h1>
      <p className="text-sm text-muted-foreground mb-8">Catalogue, availability, and reporting.</p>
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
