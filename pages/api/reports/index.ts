import { handler, requireRole } from "@/lib/api";
import { query } from "@/lib/db";

// GET — all reporting views (FR-9, §10).  Reports read straight from the
// database views defined in schema.sql.
export default handler({
  GET: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const [utilization, revenue, outstanding, active, maintenance] = await Promise.all([
      query("SELECT * FROM v_fleet_utilization ORDER BY booked_days DESC"),
      query("SELECT * FROM v_revenue_per_category ORDER BY revenue DESC"),
      query("SELECT * FROM v_outstanding_bills ORDER BY billed_at DESC"),
      query("SELECT * FROM v_active_rentals"),
      query("SELECT * FROM v_maintenance_cost ORDER BY total_cost DESC"),
    ]);
    res.status(200).json({ utilization, revenue, outstanding, active, maintenance });
  },
});
