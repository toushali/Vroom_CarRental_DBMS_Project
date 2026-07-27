import { handler, requireAuth } from "@/lib/api";
import { query } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/auth";

// GET bills — own (customer); staff see their branch, admins see all.
export default handler({
  GET: async (req, res) => {
    const session = requireAuth(req);
    const isStaff = STAFF_ROLES.includes(session.role);
    const base = `
      SELECT b.*, v.model, v.reg_no, c.name AS customer_name, br.branch_name,
             r.pickup_branch_id
      FROM bills b
      JOIN vehicles v ON v.vehicle_id = b.vehicle_id
      JOIN branches br ON br.branch_id = v.branch_id
      JOIN rentals rn ON rn.rental_id = b.rental_id
      JOIN reservations r ON r.reservation_id = rn.reservation_id
      JOIN customers c ON c.customer_id = r.customer_id`;

    if (!isStaff) {
      const rows = await query(`${base} WHERE r.customer_id = $1 ORDER BY b.billed_at DESC`, [session.id]);
      return res.status(200).json({ bills: rows });
    }
    // FR-10.2: branch staff scoped to their branch (by the reservation's pickup
    // branch); administrators see all.
    const scoped = session.role !== "administrator" && session.branch_id != null;
    const rows = scoped
      ? await query(`${base} WHERE r.pickup_branch_id = $1 ORDER BY b.billed_at DESC`, [session.branch_id])
      : await query(`${base} ORDER BY b.billed_at DESC`);
    res.status(200).json({ bills: rows });
  },
});
