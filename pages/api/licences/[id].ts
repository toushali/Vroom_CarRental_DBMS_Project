import { handler, requireRole } from "@/lib/api";
import { queryOne } from "@/lib/db";

// PATCH — staff/manager verify (or un-verify) a licence (FR-1.3, BR-3 precheck).
export default handler({
  PATCH: async (req, res) => {
    requireRole(req, ["branch_staff", "fleet_manager", "administrator"]);
    const { is_verified } = req.body ?? {};
    const row = await queryOne(
      "UPDATE driving_licences SET is_verified = $2 WHERE licence_id = $1 RETURNING *",
      [req.query.id, is_verified === true]
    );
    if (!row) return res.status(404).json({ error: "Licence not found" });
    res.status(200).json({ licence: row });
  },
});
