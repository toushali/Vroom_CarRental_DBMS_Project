import { handler, requireAuth, HttpError } from "@/lib/api";
import { query, queryOne } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/auth";

// GET one reservation (+ its bill if any); PATCH to change status
// (customer may cancel own; staff may confirm/cancel/complete).
export default handler({
  GET: async (req, res) => {
    const session = requireAuth(req);
    const r = await queryOne<any>(
      `SELECT r.*, v.model, v.reg_no, v.image_url,
              pb.branch_name AS pickup_branch, db.branch_name AS dropoff_branch,
              c.name AS customer_name, rn.rental_id
       FROM reservations r
       JOIN vehicles v  ON v.vehicle_id = r.vehicle_id
       JOIN branches pb ON pb.branch_id = r.pickup_branch_id
       JOIN branches db ON db.branch_id = r.dropoff_branch_id
       JOIN customers c ON c.customer_id = r.customer_id
       LEFT JOIN rentals rn ON rn.reservation_id = r.reservation_id
       WHERE r.reservation_id = $1`,
      [req.query.id]
    );
    if (!r) return res.status(404).json({ error: "Reservation not found" });
    if (session.kind === "customer" && r.customer_id !== session.id) {
      throw new HttpError(403, "Not your reservation");
    }
    let bill = null;
    if (r.rental_id) {
      bill = await queryOne("SELECT * FROM bills WHERE rental_id = $1", [r.rental_id]);
    }
    res.status(200).json({ reservation: r, bill });
  },

  PATCH: async (req, res) => {
    const session = requireAuth(req);
    const { status } = req.body ?? {};
    if (!["pending", "confirmed", "cancelled", "completed"].includes(status)) {
      throw new HttpError(400, "Invalid status");
    }
    const r = await queryOne<{ customer_id: number }>(
      "SELECT customer_id FROM reservations WHERE reservation_id = $1",
      [req.query.id]
    );
    if (!r) return res.status(404).json({ error: "Reservation not found" });

    const isStaff = STAFF_ROLES.includes(session.role);
    if (!isStaff) {
      // Customers may only cancel their own reservation.
      if (r.customer_id !== session.id) throw new HttpError(403, "Not your reservation");
      if (status !== "cancelled") throw new HttpError(403, "You can only cancel a reservation");
    }
    const row = await queryOne(
      "UPDATE reservations SET status = $2 WHERE reservation_id = $1 RETURNING *",
      [req.query.id, status]
    );
    res.status(200).json({ reservation: row });
  },
});
