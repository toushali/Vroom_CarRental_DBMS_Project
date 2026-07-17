import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET branches (public); POST create (Admin, FR-8.1).
export default handler({
  GET: async (_req, res) => {
    const rows = await query("SELECT * FROM branches ORDER BY branch_name");
    res.status(200).json({ branches: rows });
  },
  POST: async (req, res) => {
    requireRole(req, ["administrator"]);
    const { branch_name, city_state, address, phone_no, email } = req.body ?? {};
    const row = await queryOne(
      `INSERT INTO branches (branch_name, city_state, address, phone_no, email)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [branch_name, city_state, address || null, phone_no || null, email || null]
    );
    res.status(201).json({ branch: row });
  },
});
