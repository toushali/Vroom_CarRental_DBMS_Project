import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET categories (public); POST create (Fleet Manager / Admin, FR-2.1).
export default handler({
  GET: async (_req, res) => {
    const rows = await query("SELECT * FROM vehicle_categories ORDER BY name");
    res.status(200).json({ categories: rows });
  },
  POST: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    const { name, licence_class_required, description, base_rate_per_day, extra_km_charge, fuel_surcharge_rate, max_km_per_day } = req.body ?? {};
    const row = await queryOne(
      `INSERT INTO vehicle_categories (name, licence_class_required, description, base_rate_per_day, extra_km_charge, fuel_surcharge_rate, max_km_per_day)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name, licence_class_required || null, description || null, base_rate_per_day || 0, extra_km_charge || 0, fuel_surcharge_rate || 0, max_km_per_day || 200]
    );
    res.status(201).json({ category: row });
  },
});
