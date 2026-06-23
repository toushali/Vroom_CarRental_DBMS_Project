import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export type Role = "customer" | "staff" | "admin";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRoles = (uid: string) =>
    supabase.from("user_roles").select("role").eq("user_id", uid).then(({ data }) => {
      setRoles((data ?? []).map((r) => r.role as Role));
    });

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        setTimeout(() => { fetchRoles(s.user.id); }, 0);
      } else {
        setRoles([]);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
      if (data.session?.user) fetchRoles(data.session.user.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Re-read roles after an admin grants/revokes a role to the current user.
  const refreshRoles = async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) await fetchRoles(data.session.user.id);
  };

  const isStaff = roles.includes("staff") || roles.includes("admin");
  const isAdmin = roles.includes("admin");
  return { session, user, roles, isStaff, isAdmin, loading, refreshRoles };
}
