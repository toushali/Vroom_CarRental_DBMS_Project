import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

export default handler({
  PUT: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    const id = req.query.id;
    const { name, licence_class_required, description, base_rate_per_day, extra_km_charge, fuel_surcharge_rate, max_km_per_day } = req.body ?? {};
    const row = await queryOne(
      `UPDATE vehicle_categories SET
         name = COALESCE($2, name),
         licence_class_required = COALESCE($3, licence_class_required),
         description = COALESCE($4, description),
         base_rate_per_day = COALESCE($5, base_rate_per_day),
         extra_km_charge = COALESCE($6, extra_km_charge),
         fuel_surcharge_rate = COALESCE($7, fuel_surcharge_rate),
         max_km_per_day = COALESCE($8, max_km_per_day)
       WHERE category_id = $1 RETURNING *`,
      [id, name ?? null, licence_class_required ?? null, description ?? null, base_rate_per_day ?? null, extra_km_charge ?? null, fuel_surcharge_rate ?? null, max_km_per_day ?? null]
    );
    if (!row) return res.status(404).json({ error: "Category not found" });
    res.status(200).json({ category: row });
  },
  DELETE: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    await query("DELETE FROM vehicle_categories WHERE category_id = $1", [req.query.id]);
    res.status(200).json({ ok: true });
  },
});
