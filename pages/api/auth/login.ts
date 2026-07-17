import { handler, HttpError } from "@/lib/api";
import { queryOne } from "@/lib/db";
import { verifyPassword, signToken, setAuthCookie, Session, Role } from "@/lib/auth";

// Authenticate against staff first (back-office), then customers.
export default handler({
  POST: async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) throw new HttpError(400, "Email and password are required");

    // Staff
    const staff = await queryOne<{
      staff_id: number;
      staff_name: string;
      password_hash: string;
      role: Role;
      branch_id: number | null;
      is_active: boolean;
    }>(
      "SELECT staff_id, staff_name, password_hash, role, branch_id, is_active FROM staff WHERE email = $1",
      [email]
    );
    if (staff) {
      if (!staff.is_active) throw new HttpError(403, "This staff account is deactivated");
      if (!(await verifyPassword(password, staff.password_hash))) {
        throw new HttpError(401, "Invalid email or password");
      }
      const session: Session = {
        id: staff.staff_id,
        kind: "staff",
        role: staff.role,
        name: staff.staff_name,
        branch_id: staff.branch_id,
      };
      setAuthCookie(res, signToken(session));
      return res.status(200).json({ user: session });
    }

    // Customer
    const customer = await queryOne<{
      customer_id: number;
      name: string;
      password_hash: string;
      status: string;
    }>("SELECT customer_id, name, password_hash, status FROM customers WHERE email = $1", [email]);
    if (!customer || !(await verifyPassword(password, customer.password_hash))) {
      throw new HttpError(401, "Invalid email or password");
    }
    if (customer.status === "suspended") throw new HttpError(403, "This account is suspended");

    const session: Session = {
      id: customer.customer_id,
      kind: "customer",
      role: "customer",
      name: customer.name,
      branch_id: null,
    };
    setAuthCookie(res, signToken(session));
    res.status(200).json({ user: session });
  },
});
