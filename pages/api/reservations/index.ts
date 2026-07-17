import { handler, requireAuth } from "@/lib/api";
import { query, queryOne } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/auth";

// GET reservations (own for customers, all/branch-scoped for staff).
// POST create a reservation (FR-3.1).  Created as 'confirmed' so the database
// enforces BR-1 (no overlap), BR-2 (no maintenance block) and BR-3 (verified,
// class-matching licence) all at once.
export default handler({
  GET: async (req, res) => {
    const session = requireAuth(req);
    const isStaff = STAFF_ROLES.includes(session.role);
    const base = `
      SELECT r.*, v.model, v.reg_no, v.image_url,
             pb.branch_name AS pickup_branch, db.branch_name AS dropoff_branch,
             c.name AS customer_name,
             rn.rental_id
      FROM reservations r
      JOIN vehicles v   ON v.vehicle_id = r.vehicle_id
      JOIN branches pb  ON pb.branch_id = r.pickup_branch_id
      JOIN branches db  ON db.branch_id = r.dropoff_branch_id
      JOIN customers c  ON c.customer_id = r.customer_id
      LEFT JOIN rentals rn ON rn.reservation_id = r.reservation_id`;
    const rows = isStaff
      ? await query(`${base} ORDER BY r.start_date DESC`)
      : await query(`${base} WHERE r.customer_id = $1 ORDER BY r.start_date DESC`, [session.id]);
    res.status(200).json({ reservations: rows });
  },

  POST: async (req, res) => {
    const session = requireAuth(req);
    const customerId = session.kind === "customer" ? session.id : Number(req.body?.customer_id);
    const { vehicle_id, start_date, end_date, pickup_branch_id, dropoff_branch_id, distance } = req.body ?? {};
    if (!vehicle_id || !start_date || !end_date || !pickup_branch_id || !dropoff_branch_id) {
      return res.status(400).json({ error: "vehicle, dates and branches are required" });
    }

    // Price estimate = days * rate (vehicle rate, else category rate).
    const v = await queryOne<{ rate: string }>(
      `SELECT COALESCE(v.base_rate_per_day, vc.base_rate_per_day) AS rate
       FROM vehicles v JOIN vehicle_categories vc ON vc.category_id = v.category_id
       WHERE v.vehicle_id = $1`,
      [vehicle_id]
    );
    const days = Math.max(1, Math.ceil((new Date(end_date).getTime() - new Date(start_date).getTime()) / 86400000));
    const price = (parseFloat(v?.rate ?? "0") || 0) * days;

    const row = await queryOne(
      `INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, distance, price)
       VALUES ($1,$2,$3,$4,$5,$6,'confirmed',$7,$8) RETURNING *`,
      [customerId, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, distance || 0, price]
    );
    res.status(201).json({ reservation: row });
  },
});
