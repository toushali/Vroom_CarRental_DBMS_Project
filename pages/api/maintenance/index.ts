import { handler, requireRole, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";

// GET maintenance jobs; POST schedule a job (FR-7).  Scheduling creates an
// availability block over the window (BR-2) and sets the vehicle out of service.
export default handler({
  GET: async (_req, res) => {
    const rows = await query(
      `SELECT m.*, v.reg_no, v.model, s.staff_name
       FROM maintenance m
       JOIN vehicles v ON v.vehicle_id = m.vehicle_id
       LEFT JOIN staff s ON s.staff_id = m.staff_id
       ORDER BY m.scheduled_date DESC NULLS LAST, m.maintenance_id DESC`
    );
    res.status(200).json({ maintenance: rows });
  },

  POST: async (req, res) => {
    const session = requireRole(req, ["maintenance_technician", "fleet_manager", "administrator"]);
    const { vehicle_id, type, cost, notes, scheduled_date, blocked_to } = req.body ?? {};
    if (!vehicle_id || !scheduled_date) throw new HttpError(400, "vehicle_id and scheduled_date are required");
    const endBlock = blocked_to || scheduled_date;

    const job = await tx(async (c) => {
      const m = await c.query(
        `INSERT INTO maintenance (staff_id, vehicle_id, status, type, cost, notes, scheduled_date)
         VALUES ($1,$2,'scheduled',$3,$4,$5,$6) RETURNING *`,
        [session.id, vehicle_id, type ?? null, cost ?? 0, notes ?? null, scheduled_date]
      );
      // BR-2: block the vehicle over the maintenance window.
      await c.query(
        `INSERT INTO vehicle_availability (vehicle_id, blocked_from, blocked_to, reason)
         VALUES ($1,$2,$3,$4)`,
        [vehicle_id, scheduled_date, endBlock, `Maintenance: ${type ?? "service"}`]
      );
      await c.query("UPDATE vehicles SET status = 'under_maintenance' WHERE vehicle_id = $1", [vehicle_id]);
      return m.rows[0];
    });
    res.status(201).json({ maintenance: job });
  },
});
