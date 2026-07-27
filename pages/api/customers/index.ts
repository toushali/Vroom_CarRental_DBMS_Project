import { handler, requireRole } from "@/lib/api";
import { query } from "@/lib/db";

// GET — list customers with their licence-verification summary (staff/admin).
export default handler({
  GET: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const rows = await query(
      `SELECT c.customer_id, c.name, c.email, c.phone_no, c.status, c.created_at,
              COUNT(dl.licence_id) FILTER (WHERE dl.is_verified) AS verified_licences,
              COUNT(dl.licence_id) AS total_licences
       FROM customers c
       LEFT JOIN driving_licences dl ON dl.customer_id = c.customer_id
       GROUP BY c.customer_id
       ORDER BY c.created_at DESC`
    );
    res.status(200).json({ customers: rows });
  },
});
