import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET /api/vehicles — catalogue with optional filters (FR-2.3).
//   ?category= &fuel= &branch= &model= &from=YYYY-MM-DD &to=YYYY-MM-DD
// When from & to are given, vehicles reserved or blocked in that window are
// excluded (date-range availability).
// POST /api/vehicles — create a vehicle (Fleet Manager / Admin, FR-2.2).
export default handler({
  GET: async (req, res) => {
    const { category, fuel, branch, model, from, to } = req.query as Record<string, string>;
    const where: string[] = ["1=1"];
    const params: unknown[] = [];

    if (category) { params.push(category); where.push(`v.category_id = $${params.length}`); }
    if (branch)   { params.push(branch);   where.push(`v.branch_id = $${params.length}`); }
    if (fuel)     { params.push(fuel);      where.push(`v.fuel_type = $${params.length}`); }
    if (model)    { params.push(`%${model}%`); where.push(`v.model ILIKE $${params.length}`); }

    if (from && to) {
      params.push(from, to);
      const a = `$${params.length - 1}`, b = `$${params.length}`;
      where.push(`NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE r.vehicle_id = v.vehicle_id AND r.status <> 'cancelled'
          AND tstzrange(r.start_date, r.end_date) && tstzrange(${a}::timestamptz, ${b}::timestamptz)
      )`);
      where.push(`NOT EXISTS (
        SELECT 1 FROM vehicle_availability av
        WHERE av.vehicle_id = v.vehicle_id
          AND daterange(av.blocked_from, av.blocked_to, '[]') && daterange(${a}::date, ${b}::date, '[]')
      )`);
    }

    const rows = await query(
      `SELECT v.*, vc.name AS category_name, vc.licence_class_required, vc.max_km_per_day,
              vc.base_rate_per_day AS category_rate, b.branch_name
       FROM vehicles v
       JOIN vehicle_categories vc ON vc.category_id = v.category_id
       JOIN branches b ON b.branch_id = v.branch_id
       WHERE ${where.join(" AND ")}
       ORDER BY v.model`,
      params
    );
    res.status(200).json({ vehicles: rows });
  },

  POST: async (req, res) => {
    requireRole(req, ["fleet_manager", "administrator"]);
    const { category_id, branch_id, reg_no, model, year, fuel_type, base_rate_per_day, extra_km_charges, image_url } = req.body ?? {};
    const row = await queryOne(
      `INSERT INTO vehicles (category_id, branch_id, reg_no, model, year, fuel_type, base_rate_per_day, extra_km_charges, image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [category_id, branch_id, reg_no, model, year || null, fuel_type || null, base_rate_per_day || null, extra_km_charges || null, image_url || null]
    );
    res.status(201).json({ vehicle: row });
  },
});
