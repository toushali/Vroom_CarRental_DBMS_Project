import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET availability blocks; POST create a manual block (Fleet Manager / Admin).
export default handler({
  GET: async (_req, res) => {
    const rows = await query(
      `SELECT a.*, v.reg_no, v.model
       FROM vehicle_availability a JOIN vehicles v ON v.vehicle_id = a.vehicle_id
       ORDER BY a.blocked_from DESC`
    );
    res.status(200).json({ blocks: rows });
  },
  POST: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    const { vehicle_id, blocked_from, blocked_to, reason } = req.body ?? {};
    const row = await queryOne(
      `INSERT INTO vehicle_availability (vehicle_id, blocked_from, blocked_to, reason)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [vehicle_id, blocked_from, blocked_to, reason || null]
    );
    res.status(201).json({ block: row });
  },
});
