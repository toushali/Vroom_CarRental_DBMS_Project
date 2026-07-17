import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET single vehicle (public); PUT update / DELETE (Fleet Manager / Admin).
export default handler({
  GET: async (req, res) => {
    const id = req.query.id;
    const vehicle = await queryOne(
      `SELECT v.*, vc.name AS category_name, vc.licence_class_required, vc.max_km_per_day,
              vc.base_rate_per_day AS category_rate, vc.extra_km_charge AS category_extra_km,
              vc.fuel_surcharge_rate, b.branch_name
       FROM vehicles v
       JOIN vehicle_categories vc ON vc.category_id = v.category_id
       JOIN branches b ON b.branch_id = v.branch_id
       WHERE v.vehicle_id = $1`,
      [id]
    );
    if (!vehicle) return res.status(404).json({ error: "Vehicle not found" });
    // Upcoming blocks/reservations help the UI show availability.
    const blocks = await query(
      `SELECT blocked_from, blocked_to, reason FROM vehicle_availability
       WHERE vehicle_id = $1 AND blocked_to >= now()::date ORDER BY blocked_from`,
      [id]
    );
    res.status(200).json({ vehicle, blocks });
  },

  PUT: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    const id = req.query.id;
    const { model, year, fuel_type, base_rate_per_day, extra_km_charges, status, branch_id, category_id, image_url } = req.body ?? {};
    const row = await queryOne(
      `UPDATE vehicles SET
         model = COALESCE($2, model),
         year = COALESCE($3, year),
         fuel_type = COALESCE($4, fuel_type),
         base_rate_per_day = COALESCE($5, base_rate_per_day),
         extra_km_charges = COALESCE($6, extra_km_charges),
         status = COALESCE($7, status),
         branch_id = COALESCE($8, branch_id),
         category_id = COALESCE($9, category_id),
         image_url = COALESCE($10, image_url)
       WHERE vehicle_id = $1 RETURNING *`,
      [id, model ?? null, year ?? null, fuel_type ?? null, base_rate_per_day ?? null, extra_km_charges ?? null, status ?? null, branch_id ?? null, category_id ?? null, image_url ?? null]
    );
    if (!row) return res.status(404).json({ error: "Vehicle not found" });
    res.status(200).json({ vehicle: row });
  },

  DELETE: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    await query("DELETE FROM vehicles WHERE vehicle_id = $1", [req.query.id]);
    res.status(200).json({ ok: true });
  },
});
