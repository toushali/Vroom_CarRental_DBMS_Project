import { handler, requireRole } from "@/lib/api";
import { queryOne } from "@/lib/db";

// PATCH — staff mark a bill paid / set payment method (FR-6.5).
export default handler({
  PATCH: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const { payment_status, payment_method } = req.body ?? {};
    const row = await queryOne(
      `UPDATE bills SET
         payment_status = COALESCE($2, payment_status),
         payment_method = COALESCE($3, payment_method)
       WHERE bill_id = $1 RETURNING *`,
      [req.query.id, payment_status ?? null, payment_method ?? null]
    );
    if (!row) return res.status(404).json({ error: "Bill not found" });
    res.status(200).json({ bill: row });
  },
});
