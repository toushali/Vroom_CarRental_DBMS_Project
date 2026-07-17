import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { serialize, parse } from "cookie";
import type { NextApiRequest, NextApiResponse } from "next";

export type Role =
  | "customer"
  | "branch_staff"
  | "fleet_manager"
  | "maintenance_technician"
  | "administrator";

/** The identity carried inside the JWT session cookie. */
export interface Session {
  id: number; // customer_id or staff_id
  kind: "customer" | "staff";
  role: Role;
  name: string;
  branch_id: number | null; // set for staff, null for customers
}

const COOKIE = "vroom_token";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set (add it to .env.local)");
  return s;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(session: Session): string {
  return jwt.sign(session, secret(), { expiresIn: MAX_AGE });
}

export function setAuthCookie(res: NextApiResponse, token: string): void {
  res.setHeader(
    "Set-Cookie",
    serialize(COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: MAX_AGE,
    })
  );
}

export function clearAuthCookie(res: NextApiResponse): void {
  res.setHeader(
    "Set-Cookie",
    serialize(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 })
  );
}

/** Read and verify the session from an incoming request; null if not signed in. */
export function getSession(req: NextApiRequest): Session | null {
  const raw = req.headers.cookie ? parse(req.headers.cookie)[COOKIE] : undefined;
  if (!raw) return null;
  try {
    return jwt.verify(raw, secret()) as Session;
  } catch {
    return null;
  }
}

/** True if a role is any back-office (staff) role. */
export const STAFF_ROLES: Role[] = [
  "branch_staff",
  "fleet_manager",
  "maintenance_technician",
  "administrator",
];
