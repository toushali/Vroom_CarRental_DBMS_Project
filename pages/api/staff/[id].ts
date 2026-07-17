import { handler, requireRole } from "@/lib/api";
import { queryOne } from "@/lib/db";

// PATCH — change a staff member's role, branch, or active state (Admin, FR-8.2).
export default handler({
  PATCH: async (req, res) => {
    requireRole(req, ["administrator"]);
    const { role, branch_id, is_active } = req.body ?? {};
    const row = await queryOne(
      `UPDATE staff SET
         role = COALESCE($2, role),
         branch_id = COALESCE($3, branch_id),
         is_active = COALESCE($4, is_active)
       WHERE staff_id = $1
       RETURNING staff_id, staff_name, email, role, is_active, branch_id`,
      [req.query.id, role ?? null, branch_id ?? null, is_active ?? null]
    );
    if (!row) return res.status(404).json({ error: "Staff not found" });
    res.status(200).json({ staff: row });
  },
});
