import { handler, requireRole, HttpError } from "@/lib/api";
import { query, queryOne } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

// GET staff accounts; POST create a staff account with a role (Admin, FR-8.2).
export default handler({
  GET: async (req, res) => {
    requireRole(req, ["administrator"]);
    const rows = await query(
      `SELECT s.staff_id, s.staff_name, s.email, s.role, s.is_active, s.branch_id, b.branch_name
       FROM staff s LEFT JOIN branches b ON b.branch_id = s.branch_id
       ORDER BY s.staff_name`
    );
    res.status(200).json({ staff: rows });
  },

  POST: async (req, res) => {
    requireRole(req, ["administrator"]);
    const { staff_name, email, password, role, branch_id, phone_no } = req.body ?? {};
    if (!staff_name || !email || !password || !role) {
      throw new HttpError(400, "Name, email, password and role are required");
    }
    if (role === "customer") throw new HttpError(400, "Staff cannot have the customer role");
    const hash = await hashPassword(password);
    const row = await queryOne(
      `INSERT INTO staff (staff_name, email, password_hash, role, branch_id, phone_no)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING staff_id, staff_name, email, role, is_active, branch_id`,
      [staff_name, email, hash, role, branch_id || null, phone_no || null]
    );
    res.status(201).json({ staff: row });
  },
});
