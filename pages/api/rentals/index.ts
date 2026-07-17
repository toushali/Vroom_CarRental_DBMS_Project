import { handler, requireRole, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";

// POST /api/rentals — pickup: create a rental from a CONFIRMED reservation.
// Sets vehicle status to 'rented' (FR-4.1, UC-2).  A pre-rental inspection is
// recorded separately via /api/inspections with the returned rental_id.
export default handler({
  POST: async (req, res) => {
    const session = requireRole(req, ["branch_staff", "administrator"]);
    const { reservation_id, odometer_out_km, fuel_level_out } = req.body ?? {};
    if (!reservation_id) throw new HttpError(400, "reservation_id is required");

    const rental = await tx(async (c) => {
      const r = await c.query(
        "SELECT reservation_id, vehicle_id, status FROM reservations WHERE reservation_id = $1 FOR UPDATE",
        [reservation_id]
      );
      if (r.rowCount === 0) throw new HttpError(404, "Reservation not found");
      if (r.rows[0].status !== "confirmed") {
        throw new HttpError(400, "Only a confirmed reservation can be picked up");
      }
      const vehicleId = r.rows[0].vehicle_id;
      const ins = await c.query(
        `INSERT INTO rentals (reservation_id, vehicle_id, staff_id_issued, actual_pickup_time, odometer_out_km, fuel_level_out, rental_status)
         VALUES ($1,$2,$3, now(), $4,$5,'active') RETURNING *`,
        [reservation_id, vehicleId, session.id, odometer_out_km ?? null, fuel_level_out ?? null]
      );
      await c.query("UPDATE vehicles SET status = 'rented' WHERE vehicle_id = $1", [vehicleId]);
      return ins.rows[0];
    });
    res.status(201).json({ rental });
  },
});
