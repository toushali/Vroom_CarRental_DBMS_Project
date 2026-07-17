import { handler, requireAuth } from "@/lib/api";
import { query, queryOne } from "@/lib/db";

// GET my licences (customer) or ?customer_id= (staff); POST add a licence (FR-1.2).
export default handler({
  GET: async (req, res) => {
    const session = requireAuth(req);
    let customerId: number | null = null;
    if (session.kind === "customer") customerId = session.id;
    else if (req.query.customer_id) customerId = Number(req.query.customer_id);

    const rows = customerId
      ? await query("SELECT * FROM driving_licences WHERE customer_id = $1 ORDER BY licence_id", [customerId])
      : await query(
          `SELECT dl.*, c.name AS customer_name, c.email
           FROM driving_licences dl JOIN customers c ON c.customer_id = dl.customer_id
           ORDER BY dl.is_verified, dl.licence_id`
        );
    res.status(200).json({ licences: rows });
  },

  POST: async (req, res) => {
    const session = requireAuth(req);
    const customerId = session.kind === "customer" ? session.id : Number(req.body?.customer_id);
    const { category, issuing_state, issuing_date } = req.body ?? {};
    const row = await queryOne(
      `INSERT INTO driving_licences (customer_id, category, issuing_state, issuing_date)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [customerId, category || null, issuing_state || null, issuing_date || null]
    );
    res.status(201).json({ licence: row });
  },
});
