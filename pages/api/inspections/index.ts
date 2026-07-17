import { handler, requireRole, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";

// POST — record a pre/post-rental inspection with optional photos (FR-5.1-3).
export default handler({
  POST: async (req, res) => {
    const session = requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const { vehicle_id, rental_id, inspection_type, overall_condition, fuel_odometer_note, notes, photos } = req.body ?? {};
    if (!vehicle_id || !["pre", "post"].includes(inspection_type)) {
      throw new HttpError(400, "vehicle_id and a valid inspection_type (pre|post) are required");
    }
    const inspection = await tx(async (c) => {
      const ins = await c.query(
        `INSERT INTO inspections (staff_id, vehicle_id, rental_id, inspection_type, overall_condition, fuel_odometer_note, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [session.id, vehicle_id, rental_id ?? null, inspection_type, overall_condition ?? null, fuel_odometer_note ?? null, notes ?? null]
      );
      const inspectionId = ins.rows[0].inspection_id;
      if (Array.isArray(photos)) {
        for (const p of photos) {
          if (!p?.url) continue;
          await c.query(
            "INSERT INTO inspection_photos (inspection_id, url, caption) VALUES ($1,$2,$3)",
            [inspectionId, p.url, p.caption ?? null]
          );
        }
      }
      return ins.rows[0];
    });
    res.status(201).json({ inspection });
  },
});
