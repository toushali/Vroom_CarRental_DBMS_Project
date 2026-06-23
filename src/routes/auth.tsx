import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Vroom" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Signed in");
    navigate({ to: "/vehicles" });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}/vehicles`,
        data: { name, phone, address, dob: dob || null },
      },
    });
    if (error) { setLoading(false); return toast.error(error.message); }
    // A DB trigger creates the customers row (name/email/phone). If we have a
    // session, fill in the extra profile fields (address, DOB) right away.
    if (data.session?.user) {
      await supabase.from("customers").update({
        address: address || null,
        dob: dob || null,
      }).eq("customer_id", data.session.user.id);
    }
    setLoading(false);
    toast.success("Account created. You're signed in.");
    navigate({ to: "/vehicles" });
  };

  return (
    <div className="mx-auto max-w-md px-6 py-16 fade-up">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Welcome</h1>
      <p className="text-sm text-muted-foreground mb-6">Sign in or create a customer account.</p>
      <Tabs defaultValue="signin">
        <TabsList className="grid grid-cols-2 w-full mb-6">
          <TabsTrigger value="signin">Sign in</TabsTrigger>
          <TabsTrigger value="signup">Create account</TabsTrigger>
        </TabsList>
        <TabsContent value="signin">
          <form onSubmit={signIn} className="space-y-4">
            <div><Label>Email</Label><Input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} /></div>
            <div><Label>Password</Label><Input type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} /></div>
            <Button type="submit" disabled={loading} className="w-full">{loading ? "..." : "Sign in"}</Button>
          </form>
        </TabsContent>
        <TabsContent value="signup">
          <form onSubmit={signUp} className="space-y-4">
            <div><Label>Full name</Label><Input required value={name} onChange={(e)=>setName(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phone</Label><Input value={phone} onChange={(e)=>setPhone(e.target.value)} /></div>
              <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e)=>setDob(e.target.value)} /></div>
            </div>
            <div><Label>Address</Label><Input value={address} onChange={(e)=>setAddress(e.target.value)} placeholder="Street, city, state" /></div>
            <div><Label>Email</Label><Input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} /></div>
            <div><Label>Password</Label><Input type="password" minLength={6} required value={password} onChange={(e)=>setPassword(e.target.value)} /></div>
            <Button type="submit" disabled={loading} className="w-full">{loading ? "..." : "Create account"}</Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
