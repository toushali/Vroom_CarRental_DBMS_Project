import { handler, requireRole } from "@/lib/api";
import { query } from "@/lib/db";

// GET — reporting views (FR-9, §10).  Revenue per category supports an optional
// selectable period via ?from=YYYY-MM-DD&to=YYYY-MM-DD (FR-9.2); the other
// reports read straight from the database views.
export default handler({
  GET: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const { from, to } = req.query as Record<string, string>;

    const revenue =
      from && to
        ? await query(
            `SELECT vc.category_id, vc.name AS category,
                    COUNT(b.bill_id) AS bills,
                    COALESCE(SUM(b.total_amount), 0)::NUMERIC(12,2) AS revenue
             FROM vehicle_categories vc
             LEFT JOIN vehicles v ON v.category_id = vc.category_id
             LEFT JOIN bills b ON b.vehicle_id = v.vehicle_id
                              AND b.billed_at >= $1::date
                              AND b.billed_at < ($2::date + 1)
             GROUP BY vc.category_id, vc.name
             ORDER BY revenue DESC`,
            [from, to]
          )
        : await query("SELECT * FROM v_revenue_per_category ORDER BY revenue DESC");

    const [utilization, outstanding, active, maintenance] = await Promise.all([
      query("SELECT * FROM v_fleet_utilization ORDER BY booked_days DESC"),
      query("SELECT * FROM v_outstanding_bills ORDER BY billed_at DESC"),
      query("SELECT * FROM v_active_rentals"),
      query("SELECT * FROM v_maintenance_cost ORDER BY total_cost DESC"),
    ]);

    res.status(200).json({
      utilization,
      revenue,
      outstanding,
      active,
      maintenance,
      period: from && to ? { from, to } : null,
    });
  },
});
