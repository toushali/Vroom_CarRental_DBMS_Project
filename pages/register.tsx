import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/useUser";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", address: "", dob: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/auth/register", { method: "POST", body: JSON.stringify(form) });
      window.location.href = "/vehicles";
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-gray-500">Register as a customer to reserve vehicles.</p>
      <form onSubmit={submit} className="card mt-6 space-y-4">
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div>
          <label className="label">Full name</label>
          <input className="input" required value={form.name} onChange={set("name")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={set("phone")} />
          </div>
          <div>
            <label className="label">Date of birth</label>
            <input className="input" type="date" value={form.dob} onChange={set("dob")} />
          </div>
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={set("address")} placeholder="Street, city, state" />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" required value={form.email} onChange={set("email")} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" minLength={6} required value={form.password} onChange={set("password")} />
        </div>
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating…" : "Create account"}
        </button>
        <p className="text-center text-sm text-gray-500">
          Already have an account? <Link href="/login" className="text-brand hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
