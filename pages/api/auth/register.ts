import { handler, HttpError } from "@/lib/api";
import { queryOne } from "@/lib/db";
import { hashPassword, signToken, setAuthCookie, Session } from "@/lib/auth";

// FR-1.1: customer self-registration (name, email, phone, address, DOB).
export default handler({
  POST: async (req, res) => {
    const { name, email, password, phone, address, dob } = req.body ?? {};
    if (!name || !email || !password) {
      throw new HttpError(400, "Name, email and password are required");
    }
    if (String(password).length < 6) {
      throw new HttpError(400, "Password must be at least 6 characters");
    }
    const hash = await hashPassword(password);
    const row = await queryOne<{ customer_id: number; name: string }>(
      `INSERT INTO customers (name, email, password_hash, phone_no, address, dob)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING customer_id, name`,
      [name, email, hash, phone || null, address || null, dob || null]
    );
    if (!row) throw new HttpError(500, "Could not create account");

    const session: Session = {
      id: row.customer_id,
      kind: "customer",
      role: "customer",
      name: row.name,
      branch_id: null,
    };
    setAuthCookie(res, signToken(session));
    res.status(201).json({ user: session });
  },
});
