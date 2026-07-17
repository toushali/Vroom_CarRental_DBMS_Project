import { handler, requireRole } from "@/lib/api";
import { query } from "@/lib/db";

export default handler({
  DELETE: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    await query("DELETE FROM vehicle_availability WHERE availability_id = $1", [req.query.id]);
    res.status(200).json({ ok: true });
  },
});
