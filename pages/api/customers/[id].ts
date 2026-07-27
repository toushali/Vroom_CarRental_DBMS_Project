import { handler, requireRole, HttpError } from "@/lib/api";
import { queryOne } from "@/lib/db";

// PATCH — set customer status active/suspended (FR-1.4). Admin only.
export default handler({
  PATCH: async (req, res) => {
    requireRole(req, ["administrator"]);
    const { status } = req.body ?? {};
    if (!["active", "suspended"].includes(status)) {
      throw new HttpError(400, "status must be 'active' or 'suspended'");
    }
    const row = await queryOne(
      "UPDATE customers SET status = $2 WHERE customer_id = $1 RETURNING customer_id, name, email, status",
      [req.query.id, status]
    );
    if (!row) return res.status(404).json({ error: "Customer not found" });
    res.status(200).json({ customer: row });
  },
});
