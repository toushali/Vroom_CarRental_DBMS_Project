import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/vehicles/")({
  head: () => ({ meta: [{ title: "Vehicles — Vroom" }] }),
  component: VehiclesPage,
});

type Row = {
  vehicle_id: string; model: string; reg_no: string; year: number | null; fuel_type: string | null;
  base_rate_per_day: number | null; status: string; image_url: string | null; branch_id: string;
  vehicle_categories: { category_name: string } | null;
  branches: { branch_name: string; city_state: string } | null;
};

function VehiclesPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [fuel, setFuel] = useState("all");
  const [branch, setBranch] = useState("all");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [cats, setCats] = useState<{ category_id: string; category_name: string }[]>([]);
  const [branches, setBranches] = useState<{ branch_id: string; branch_name: string }[]>([]);
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [checkingDates, setCheckingDates] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from("vehicles").select("vehicle_id,model,reg_no,year,fuel_type,base_rate_per_day,status,image_url,branch_id,vehicle_categories(category_name),branches(branch_name,city_state)").order("model"),
      supabase.from("vehicle_categories").select("category_id,category_name"),
      supabase.from("branches").select("branch_id,branch_name").eq("is_active", true),
    ]).then(([vRes, cRes, bRes]) => {
      setRows((vRes.data as any) ?? []);
      setCats(cRes.data ?? []);
      setBranches(bRes.data ?? []);
      setLoading(false);
    });
  }, []);

  // BR-1 / BR-2: when a date range is chosen, compute which vehicles are blocked
  // by an overlapping reservation or maintenance/availability window.
  useEffect(() => {
    if (!start || !end || new Date(end) <= new Date(start)) { setUnavailable(new Set()); return; }
    setCheckingDates(true);
    const startIso = `${start}T00:00:00`;
    const endIso = `${end}T23:59:59`;
    Promise.all([
      supabase.from("reservations").select("vehicle_id").neq("status", "cancelled")
        .lte("start_date", endIso).gte("end_date", startIso),
      supabase.from("vehicle_availability").select("vehicle_id")
        .lte("blocked_from", end).gte("blocked_to", start),
    ]).then(([resv, avail]) => {
      const set = new Set<string>();
      (resv.data ?? []).forEach((r: any) => set.add(r.vehicle_id));
      (avail.data ?? []).forEach((a: any) => set.add(a.vehicle_id));
      setUnavailable(set);
      setCheckingDates(false);
    });
  }, [start, end]);

  const fuels = useMemo(
    () => Array.from(new Set(rows.map((r) => r.fuel_type).filter((x): x is string => !!x))),
    [rows]
  );
  const datesActive = !!(start && end && new Date(end) > new Date(start));

  const filtered = rows.filter((r) => {
    if (cat !== "all" && r.vehicle_categories?.category_name !== cat) return false;
    if (fuel !== "all" && r.fuel_type !== fuel) return false;
    if (branch !== "all" && r.branch_id !== branch) return false;
    if (datesActive && unavailable.has(r.vehicle_id)) return false;
    if (q && !`${r.model} ${r.reg_no} ${r.branches?.branch_name}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 fade-up">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Available vehicles</h1>
      <p className="text-sm text-muted-foreground mb-6">Browse the fleet and reserve one for your dates.</p>

      {/* Filters */}
      <div className="border border-border rounded-lg p-4 mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-1">
          <Label className="text-xs text-muted-foreground">Search</Label>
          <Input placeholder="Model, plate, branch..." value={q} onChange={(e)=>setQ(e.target.value)} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Category</Label>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {cats.map((c) => <SelectItem key={c.category_id} value={c.category_name}>{c.category_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Fuel</Label>
          <Select value={fuel} onValueChange={setFuel}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All fuels</SelectItem>
              {fuels.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Branch</Label>
          <Select value={branch} onValueChange={setBranch}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All branches</SelectItem>
              {branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Available from</Label>
          <Input type="date" value={start} onChange={(e)=>setStart(e.target.value)} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Available to</Label>
          <Input type="date" value={end} onChange={(e)=>setEnd(e.target.value)} />
        </div>
      </div>

      {datesActive && (
        <p className="text-xs text-muted-foreground mb-4">
          {checkingDates ? "Checking availability…" : `Showing vehicles free from ${start} to ${end}.`}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border border-border rounded-lg overflow-hidden">
              <Skeleton className="aspect-[16/10] w-full" />
              <div className="p-5 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((v) => (
            <Link key={v.vehicle_id} to="/vehicles/$id" params={{ id: v.vehicle_id }}
              className="border border-border rounded-lg overflow-hidden hover:border-foreground/20 hover:shadow-sm transition-all group">
              <div className="aspect-[16/10] bg-white overflow-hidden flex items-center justify-center p-4 border-b border-border">
                {v.image_url && <img src={v.image_url} alt={v.model} loading="lazy" className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-500" style={{ mixBlendMode: "multiply" }} />}
              </div>
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-medium">{v.model}</h3>
                    <p className="text-xs text-muted-foreground">{v.vehicle_categories?.category_name} · {v.year} · {v.fuel_type}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">{v.status}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{v.branches?.branch_name}, {v.branches?.city_state}</p>
                <p className="text-sm"><span className="font-semibold">₹{Number(v.base_rate_per_day ?? 0).toFixed(2)}</span> <span className="text-muted-foreground">/ day</span></p>
              </div>
            </Link>
          ))}
          {filtered.length === 0 && <p className="text-sm text-muted-foreground col-span-full py-8 text-center">No vehicles match your filters.</p>}
        </div>
      )}
    </div>
  );
}
