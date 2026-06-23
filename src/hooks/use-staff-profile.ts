import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export type StaffRow = {
  staff_id: string; branch_id: string | null; staff_name: string;
  email: string; role: string; is_active: boolean;
};

/**
 * Loads the current user's staff profile (if any). Branch scoping rule:
 * admins see everything (branchId = null), staff are scoped to their branch.
 */
export function useStaffProfile() {
  const { user, isAdmin, isStaff } = useAuth();
  const [staff, setStaff] = useState<StaffRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setStaff(null); setLoading(false); return; }
    supabase.from("staff").select("*").eq("staff_id", user.id).maybeSingle()
      .then(({ data }) => { setStaff((data as StaffRow) ?? null); setLoading(false); });
  }, [user]);

  // Admins are not branch-scoped; staff are limited to their own branch.
  const branchId = isAdmin ? null : staff?.branch_id ?? null;
  return { staff, branchId, isAdmin, isStaff, loading };
}
