import { handler, requireRole, HttpError } from "@/lib/api";
import { queryOne, tx } from "@/lib/db";

// PATCH /api/rentals/[id] — return the vehicle and generate the itemized bill
// (FR-4.2, FR-6, UC-3).  Charges = duration + extra-km + fuel + damage + tax.
// Damage is summed from damage_reports on this rental's POST inspection; the
// BR-4 trigger on `bills` rejects damage charges without that evidence.
const TAX_RATE = 0.18;

export default handler({
  GET: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const rental = await queryOne(
      `SELECT rn.*, v.model, v.reg_no, c2.max_km_per_day, c.name AS customer_name,
              r.start_date, r.end_date, r.dropoff_branch_id, b.bill_id
       FROM rentals rn
       JOIN vehicles v ON v.vehicle_id = rn.vehicle_id
       JOIN vehicle_categories c2 ON c2.category_id = v.category_id
       JOIN reservations r ON r.reservation_id = rn.reservation_id
       JOIN customers c ON c.customer_id = r.customer_id
       LEFT JOIN bills b ON b.rental_id = rn.rental_id
       WHERE rn.rental_id = $1`,
      [req.query.id]
    );
    if (!rental) return res.status(404).json({ error: "Rental not found" });
    res.status(200).json({ rental });
  },

  PATCH: async (req, res) => {
    requireRole(req, ["branch_staff", "administrator"]);
    const rentalId = req.query.id;
    const { odometer_in_km, fuel_level_in } = req.body ?? {};

    const result = await tx(async (c) => {
      // Load rental + reservation + category rates.
      const q = await c.query(
        `SELECT rn.rental_id, rn.vehicle_id, rn.odometer_out_km, rn.fuel_level_out,
                r.reservation_id, r.start_date, r.end_date, r.dropoff_branch_id,
                COALESCE(v.base_rate_per_day, vc.base_rate_per_day) AS day_rate,
                COALESCE(v.extra_km_charges, vc.extra_km_charge) AS extra_km_rate,
                vc.fuel_surcharge_rate, vc.max_km_per_day
         FROM rentals rn
         JOIN reservations r ON r.reservation_id = rn.reservation_id
         JOIN vehicles v ON v.vehicle_id = rn.vehicle_id
         JOIN vehicle_categories vc ON vc.category_id = v.category_id
         WHERE rn.rental_id = $1 FOR UPDATE`,
        [rentalId]
      );
      if (q.rowCount === 0) throw new HttpError(404, "Rental not found");
      const rn = q.rows[0];

      const days = Math.max(1, Math.ceil(
        (new Date(rn.end_date).getTime() - new Date(rn.start_date).getTime()) / 86400000
      ));
      const dayRate = parseFloat(rn.day_rate ?? "0") || 0;
      const extraKmRate = parseFloat(rn.extra_km_rate ?? "0") || 0;
      const fuelRate = parseFloat(rn.fuel_surcharge_rate ?? "0") || 0;
      const maxKmPerDay = rn.max_km_per_day ?? 0;

      const odoOut = rn.odometer_out_km ?? 0;
      const odoIn = odometer_in_km ?? odoOut;
      const distance = Math.max(0, odoIn - odoOut);
      const allowance = maxKmPerDay * days;
      const extraKm = Math.max(0, distance - allowance);

      const fuelOut = rn.fuel_level_out ?? 0;
      const fuelIn = fuel_level_in ?? fuelOut;
      const fuelDeficit = Math.max(0, fuelOut - fuelIn); // percentage points not refilled

      const duration_charges = +(dayRate * days).toFixed(2);
      const extra_km_charges = +(extraKm * extraKmRate).toFixed(2);
      const fuel_charges = +(fuelDeficit * fuelRate).toFixed(2);

      // Damage total from this rental's post inspection.
      const dmg = await c.query(
        `SELECT COALESCE(SUM(d.estimated_cost),0) AS total
         FROM inspections i JOIN damage_reports d ON d.inspection_id = i.inspection_id
         WHERE i.rental_id = $1 AND i.inspection_type = 'post'`,
        [rentalId]
      );
      const damage_charges = +(parseFloat(dmg.rows[0].total) || 0).toFixed(2);

      const subtotal = duration_charges + extra_km_charges + fuel_charges + damage_charges;
      const tax_amount = +(subtotal * TAX_RATE).toFixed(2);
      const total_amount = +(subtotal + tax_amount).toFixed(2);

      // Update the rental with return details.
      await c.query(
        `UPDATE rentals SET odometer_in_km = $2, fuel_level_in = $3,
           actual_dropoff_time = now(), rental_status = 'returned'
         WHERE rental_id = $1`,
        [rentalId, odoIn, fuelIn]
      );

      // Insert the bill (BR-4 trigger validates damage evidence).
      const bill = await c.query(
        `INSERT INTO bills (rental_id, vehicle_id, duration_charges, extra_km_charges,
                            fuel_charges, damage_charges, tax_amount, total_amount)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [rentalId, rn.vehicle_id, duration_charges, extra_km_charges, fuel_charges, damage_charges, tax_amount, total_amount]
      );

      // Complete the reservation; return the vehicle to 'available' at the
      // drop-off branch (supports one-way rentals, FR-4.4).
      await c.query("UPDATE reservations SET status = 'completed' WHERE reservation_id = $1", [rn.reservation_id]);
      await c.query("UPDATE vehicles SET status = 'available', branch_id = $2 WHERE vehicle_id = $1",
        [rn.vehicle_id, rn.dropoff_branch_id]);

      return bill.rows[0];
    });

    res.status(200).json({ bill: result });
  },
});
