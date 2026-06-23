import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getSpecs } from "@/lib/vehicle-specs";
import { AlertTriangle, Ban } from "lucide-react";

export const Route = createFileRoute("/vehicles/$id")({
  component: VehicleDetail,
});

function VehicleDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [licences, setLicences] = useState<any[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    supabase.from("vehicles").select("*,vehicle_categories(*),branches(*)").eq("vehicle_id", id).single()
      .then(({ data }) => { setV(data); setPickup(data?.branch_id ?? ""); setDropoff(data?.branch_id ?? ""); });
    supabase.from("branches").select("*").eq("is_active", true).then(({ data }) => setBranches(data ?? []));
  }, [id]);

  useEffect(() => {
    if (!user) { setLicences([]); return; }
    supabase.from("driving_licences").select("category,is_verified").eq("customer_id", user.id)
      .then(({ data }) => setLicences(data ?? []));
  }, [user]);

  // BR-1 / BR-2: check this vehicle for overlapping reservation or block
  useEffect(() => {
    if (!start || !end || new Date(end) <= new Date(start)) { setConflict(false); return; }
    setChecking(true);
    const startIso = new Date(start).toISOString();
    const endIso = new Date(end).toISOString();
    const dStart = start.slice(0, 10);
    const dEnd = end.slice(0, 10);
    Promise.all([
      supabase.from("reservations").select("reservation_id").eq("vehicle_id", id).neq("status", "cancelled")
        .lte("start_date", endIso).gte("end_date", startIso),
      supabase.from("vehicle_availability").select("availability_id").eq("vehicle_id", id)
        .lte("blocked_from", dEnd).gte("blocked_to", dStart),
    ]).then(([resv, avail]) => {
      setConflict((resv.data?.length ?? 0) > 0 || (avail.data?.length ?? 0) > 0);
      setChecking(false);
    });
  }, [start, end, id]);

  if (!v) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10 space-y-4">
        <Skeleton className="aspect-[16/9] w-full rounded-lg" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    );
  }

  const days = start && end ? Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000)) : 0;
  const price = days * Number(v.base_rate_per_day ?? v.vehicle_categories?.base_rate_per_day ?? 0);

  const requiredClass: string | null = v.vehicle_categories?.licence_class_required ?? null;
  const hasValidLicence = licences.some((l) => l.is_verified && (!requiredClass || l.category === requiredClass));
  const showLicenceWarning = !!user && !hasValidLicence;

  const reserve = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (!start || !end || new Date(end) <= new Date(start)) return toast.error("Pick valid dates");
    if (conflict) return toast.error("This vehicle isn't available for those dates");
    setSubmitting(true);
    const { error } = await supabase.from("reservations").insert({
      customer_id: user.id, vehicle_id: v.vehicle_id,
      pickup_branch_id: pickup, dropoff_branch_id: dropoff,
      start_date: new Date(start).toISOString(), end_date: new Date(end).toISOString(),
      price, status: "pending",
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Reservation created");
    navigate({ to: "/bookings" });
  };

  const specs = getSpecs(v.vehicle_categories?.category_name, v.fuel_type);
  const specItems: [string, string][] = [
    ["Engine", specs.engine],
    ["Turbo / induction", specs.turbo],
    ["Transmission", specs.transmission],
    ["Drivetrain", specs.drivetrain],
    ["Aerodynamics", specs.aerodynamics],
    ["Seating", specs.seating],
    ["Top speed", specs.topSpeed],
    ["0–100 km/h", specs.zeroToHundred],
    ["Mileage", specs.mileage],
  ];

  const canReserve = !submitting && !conflict && days > 0;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 fade-up">
      {v.image_url && (
        <div className="aspect-[16/9] mb-6 rounded-lg overflow-hidden border border-border bg-white flex items-center justify-center p-8">
          <img src={v.image_url} alt={v.model} className="max-w-full max-h-full object-contain" style={{ mixBlendMode: "multiply" }} />
        </div>
      )}
      <h1 className="text-3xl font-semibold tracking-tight">{v.model}</h1>
      <p className="text-sm text-muted-foreground mb-6">{v.vehicle_categories?.category_name} · {v.reg_no} · {v.year} · {v.fuel_type}</p>

      <div className="grid grid-cols-2 gap-4 text-sm border border-border rounded-lg p-5 mb-6">
        <div><span className="text-muted-foreground">Base rate / day</span><div className="font-medium">₹{Number(v.base_rate_per_day ?? 0).toFixed(2)}</div></div>
        <div><span className="text-muted-foreground">Extra km charge</span><div className="font-medium">₹{Number(v.extra_km_charges ?? 0).toFixed(2)}</div></div>
        <div><span className="text-muted-foreground">Home branch</span><div className="font-medium">{v.branches?.branch_name}</div></div>
        <div><span className="text-muted-foreground">Status</span><div className="font-medium capitalize">{v.status}</div></div>
      </div>

      <h2 className="font-medium mb-3">Specifications</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-sm border border-border rounded-lg p-5 mb-8">
        {specItems.map(([k, val]) => (
          <div key={k}><span className="text-muted-foreground text-xs uppercase tracking-wide">{k}</span><div className="font-medium">{val}</div></div>
        ))}
      </div>

      <h2 className="font-medium mb-3">Reserve</h2>

      {requiredClass && (
        <p className="text-xs text-muted-foreground mb-3">Requires a verified <span className="font-medium">Class {requiredClass}</span> driving licence.</p>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div><Label>Start date</Label><Input type="datetime-local" value={start} onChange={(e)=>setStart(e.target.value)} /></div>
        <div><Label>End date</Label><Input type="datetime-local" value={end} onChange={(e)=>setEnd(e.target.value)} /></div>
        <div><Label>Pickup branch</Label>
          <Select value={pickup} onValueChange={setPickup}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Drop-off branch</Label>
          <Select value={dropoff} onValueChange={setDropoff}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{branches.map((b) => <SelectItem key={b.branch_id} value={b.branch_id}>{b.branch_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {/* BR-1/BR-2: availability conflict — warn + block */}
      {conflict && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 mb-4 text-sm">
          <Ban className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
          <div><span className="font-medium text-destructive">Not available for these dates.</span> <span className="text-muted-foreground">This vehicle has an overlapping reservation or maintenance block. Try different dates.</span></div>
        </div>
      )}

      {/* BR-3: licence soft warning — allowed, but flagged */}
      {showLicenceWarning && !conflict && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 mb-4 text-sm">
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <span className="font-medium text-amber-700">No verified {requiredClass ? `Class ${requiredClass} ` : ""}licence on file.</span>{" "}
            <span className="text-muted-foreground">You can still reserve, but staff will need to verify your licence before pickup. Add one in your account.</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border pt-4">
        <div className="text-sm text-muted-foreground">
          {checking ? "Checking…" : <>{days} day(s) · <span className="text-foreground font-semibold">₹{price.toFixed(2)}</span></>}
        </div>
        <Button onClick={reserve} disabled={!canReserve}>
          {submitting ? "..." : conflict ? "Unavailable" : user ? "Confirm reservation" : "Sign in to reserve"}
        </Button>
      </div>
    </div>
  );
}
