import { handler, requireRole, HttpError } from "@/lib/api";
import { queryOne } from "@/lib/db";

// POST — raise a damage report from an inspection (FR-5.4).
export default handler({
  POST: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const { inspection_id, damage_area_severity, estimated_cost, photo_id } = req.body ?? {};
    if (!inspection_id) throw new HttpError(400, "inspection_id is required");
    const row = await queryOne(
      `INSERT INTO damage_reports (inspection_id, damage_area_severity, estimated_cost, photo_id)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [inspection_id, damage_area_severity ?? null, estimated_cost ?? 0, photo_id ?? null]
    );
    res.status(201).json({ damage: row });
  },
});
