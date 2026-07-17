import { handler, requireRole } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

export default handler({
  PUT: async (req, res) => {
    requireRole(req, ["administrator"]);
    const id = req.query.id;
    const { branch_name, city_state, address, phone_no, email, is_active } = req.body ?? {};
    const row = await queryOne(
      `UPDATE branches SET
         branch_name = COALESCE($2, branch_name),
         city_state = COALESCE($3, city_state),
         address = COALESCE($4, address),
         phone_no = COALESCE($5, phone_no),
         email = COALESCE($6, email),
         is_active = COALESCE($7, is_active)
       WHERE branch_id = $1 RETURNING *`,
      [id, branch_name ?? null, city_state ?? null, address ?? null, phone_no ?? null, email ?? null, is_active ?? null]
    );
    if (!row) return res.status(404).json({ error: "Branch not found" });
    res.status(200).json({ branch: row });
  },
  DELETE: async (req, res) => {
    requireRole(req, ["administrator"]);
    await query("DELETE FROM branches WHERE branch_id = $1", [req.query.id]);
    res.status(200).json({ ok: true });
  },
});
