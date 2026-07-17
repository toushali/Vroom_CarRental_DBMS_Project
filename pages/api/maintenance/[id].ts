import { handler, requireRole, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";

// PATCH — complete a maintenance job (FR-7.3): restore the vehicle to
// 'available' and clear the availability block created when it was scheduled.
export default handler({
  PATCH: async (req, res) => {
    requireRole(req, ["maintenance_technician", "fleet_manager", "administrator"]);
    const id = req.query.id;
    const { status, cost } = req.body ?? {};

    const job = await tx(async (c) => {
      const m = await c.query("SELECT vehicle_id, scheduled_date FROM maintenance WHERE maintenance_id = $1", [id]);
      if (m.rowCount === 0) throw new HttpError(404, "Maintenance job not found");
      const vehicleId = m.rows[0].vehicle_id;

      if (status === "completed") {
        const upd = await c.query(
          `UPDATE maintenance SET status='completed', completed_date = now()::date,
             cost = COALESCE($2, cost) WHERE maintenance_id = $1 RETURNING *`,
          [id, cost ?? null]
        );
        // Remove the maintenance hold and put the vehicle back in service.
        await c.query(
          "DELETE FROM vehicle_availability WHERE vehicle_id = $1 AND reason LIKE 'Maintenance:%'",
          [vehicleId]
        );
        await c.query("UPDATE vehicles SET status = 'available' WHERE vehicle_id = $1", [vehicleId]);
        return upd.rows[0];
      }
      const upd = await c.query(
        `UPDATE maintenance SET status = COALESCE($2, status), cost = COALESCE($3, cost)
         WHERE maintenance_id = $1 RETURNING *`,
        [id, status ?? null, cost ?? null]
      );
      return upd.rows[0];
    });
    res.status(200).json({ maintenance: job });
  },
});
