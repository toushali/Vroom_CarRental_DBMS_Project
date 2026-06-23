import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { BadgeCheck, Clock, Plus } from "lucide-react";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My account — Vroom" }] }),
  component: AccountPage,
});

type Customer = {
  customer_id: string; name: string; email: string; phone_no: string | null;
  address: string | null; dob: string | null; status: string; created_at: string;
};
type Licence = {
  licence_id: string; category: string | null; issuing_state: string | null;
  issuing_date: string | null; is_verified: boolean;
};

function AccountPage() {
  const { user, loading: authLoading } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [licences, setLicences] = useState<Licence[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // profile fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");

  // new licence fields
  const [lClass, setLClass] = useState("");
  const [lState, setLState] = useState("");
  const [lDate, setLDate] = useState("");
  const [addingLicence, setAddingLicence] = useState(false);

  const loadLicences = (uid: string) =>
    supabase.from("driving_licences").select("licence_id,category,issuing_state,issuing_date,is_verified")
      .eq("customer_id", uid).then(({ data }) => setLicences(data ?? []));

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    Promise.all([
      supabase.from("customers").select("*").eq("customer_id", user.id).maybeSingle(),
      loadLicences(user.id),
      supabase.from("vehicle_categories").select("licence_class_required"),
    ]).then(([cRes, , catRes]) => {
      const c = cRes.data as Customer | null;
      if (c) {
        setCustomer(c);
        setName(c.name ?? ""); setPhone(c.phone_no ?? "");
        setAddress(c.address ?? ""); setDob(c.dob ?? "");
      }
      const uniq = Array.from(new Set((catRes.data ?? [])
        .map((r) => r.licence_class_required).filter((x): x is string => !!x)));
      setClasses(uniq);
      setLoading(false);
    });
  }, [user, authLoading]);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("customers").update({
      name, phone_no: phone || null, address: address || null, dob: dob || null,
    }).eq("customer_id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  const addLicence = async () => {
    if (!user) return;
    if (!lClass) return toast.error("Pick a licence class");
    setAddingLicence(true);
    const { error } = await supabase.from("driving_licences").insert({
      customer_id: user.id, category: lClass, issuing_state: lState || null,
      issuing_date: lDate || null, is_verified: false,
    });
    setAddingLicence(false);
    if (error) return toast.error(error.message);
    toast.success("Licence added — pending staff verification");
    setLClass(""); setLState(""); setLDate("");
    loadLicences(user.id);
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-muted-foreground mb-4">Sign in to view your account.</p>
        <Link to="/auth"><Button>Sign in</Button></Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-8 fade-up">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My account</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and driving licences.</p>
      </div>

      {/* Profile */}
      <section className="border border-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold">Profile</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">{customer?.status ?? "active"}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Full name</Label><Input value={name} onChange={(e)=>setName(e.target.value)} /></div>
          <div><Label>Email</Label><Input value={customer?.email ?? user.email ?? ""} disabled /></div>
          <div><Label>Phone</Label><Input value={phone} onChange={(e)=>setPhone(e.target.value)} /></div>
          <div><Label>Date of birth</Label><Input type="date" value={dob ?? ""} onChange={(e)=>setDob(e.target.value)} /></div>
          <div className="md:col-span-2"><Label>Address</Label><Input value={address} onChange={(e)=>setAddress(e.target.value)} placeholder="Street, city, state" /></div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={saveProfile} disabled={saving}>{saving ? "Saving..." : "Save profile"}</Button>
        </div>
      </section>

      {/* Licences */}
      <section className="border border-border rounded-lg p-6">
        <h2 className="font-semibold mb-1">Driving licences</h2>
        <p className="text-sm text-muted-foreground mb-5">
          A verified licence matching the vehicle's class is required to reserve. New licences start unverified until staff confirm them.
        </p>

        <div className="space-y-2 mb-6">
          {licences.length === 0 && <p className="text-sm text-muted-foreground">No licences added yet.</p>}
          {licences.map((l) => (
            <div key={l.licence_id} className="flex items-center justify-between border border-border rounded-lg px-4 py-3">
              <div>
                <div className="font-medium text-sm">Class {l.category ?? "—"}</div>
                <div className="text-xs text-muted-foreground">
                  {l.issuing_state || "Unknown state"}{l.issuing_date ? ` · issued ${l.issuing_date}` : ""}
                </div>
              </div>
              {l.is_verified ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <BadgeCheck className="h-4 w-4" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                  <Clock className="h-4 w-4" /> Pending
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-5">
          <h3 className="text-sm font-medium mb-3">Add a licence</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <Label>Licence class</Label>
              {classes.length > 0 ? (
                <Select value={lClass} onValueChange={setLClass}>
                  <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>{classes.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Input value={lClass} onChange={(e)=>setLClass(e.target.value)} placeholder="e.g. LMV" />
              )}
            </div>
            <div><Label>Issuing state</Label><Input value={lState} onChange={(e)=>setLState(e.target.value)} /></div>
            <div><Label>Issuing date</Label><Input type="date" value={lDate} onChange={(e)=>setLDate(e.target.value)} /></div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={addLicence} disabled={addingLicence}>
              <Plus className="h-4 w-4 mr-1" />{addingLicence ? "Adding..." : "Add licence"}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
