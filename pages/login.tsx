import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api } from "@/lib/useUser";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await api<{ user: { role: string } }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      // Route each role to a sensible landing page.
      const dest =
        user.role === "administrator" ? "/admin"
        : user.role === "fleet_manager" ? "/manage/vehicles"
        : user.role === "maintenance_technician" ? "/maintenance"
        : user.role === "branch_staff" ? "/staff"
        : "/vehicles";
      window.location.href = dest; // full reload so the nav picks up the session
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-gray-500">Welcome back to Vroom.</p>
      <form onSubmit={submit} className="card mt-6 space-y-4">
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-center text-sm text-gray-500">
          No account? <Link href="/register" className="text-brand hover:underline">Register</Link>
        </p>
      </form>
      <p className="mt-4 text-center text-xs text-gray-400">
        Demo accounts (password <code>password123</code>): admin@, staff@, manager@, tech@, customer@vroom.example
      </p>
    </div>
  );
}
