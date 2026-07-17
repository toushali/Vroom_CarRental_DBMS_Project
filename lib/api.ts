import type { NextApiRequest, NextApiResponse } from "next";
import { getSession, Role, Session } from "./auth";

/** Thrown by guards to short-circuit a handler with an HTTP status. */
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Require a signed-in user; throws 401 otherwise. */
export function requireAuth(req: NextApiRequest): Session {
  const session = getSession(req);
  if (!session) throw new HttpError(401, "Not signed in");
  return session;
}

/** Require the signed-in user to hold one of the given roles; throws 403 otherwise. */
export function requireRole(req: NextApiRequest, roles: Role[]): Session {
  const session = requireAuth(req);
  if (!roles.includes(session.role)) {
    throw new HttpError(403, "You do not have access to this action");
  }
  return session;
}

/**
 * Dispatch by HTTP method and translate thrown HttpErrors / Postgres errors
 * into clean JSON responses.  Postgres RAISE EXCEPTION messages (e.g. the
 * BR-1..BR-4 rules) are surfaced to the client as 400s.
 */
export function handler(
  handlers: Partial<
    Record<"GET" | "POST" | "PUT" | "PATCH" | "DELETE", (req: NextApiRequest, res: NextApiResponse) => Promise<void> | void>
  >
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const method = (req.method ?? "GET") as keyof typeof handlers;
    const fn = handlers[method];
    if (!fn) {
      res.setHeader("Allow", Object.keys(handlers).join(", "));
      return res.status(405).json({ error: `Method ${req.method} not allowed` });
    }
    try {
      await fn(req, res);
    } catch (err: unknown) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      // Postgres errors carry a `code`; business-rule violations use RAISE
      // EXCEPTION (code P0001) and unique/exclusion violations use 23xxx.
      const e = err as { code?: string; message?: string; detail?: string };
      if (e.code === "23505") return res.status(409).json({ error: "That record already exists (duplicate)." });
      if (e.code === "23P01") return res.status(409).json({ error: "Those dates overlap an existing reservation (BR-1)." });
      if (e.code === "P0001") return res.status(400).json({ error: e.message ?? "Business rule violation" });
      if (e.code === "23503") return res.status(400).json({ error: "Referenced record does not exist." });
      if (e.code === "23514") return res.status(400).json({ error: "A value failed a validation check." });
      console.error(err);
      return res.status(500).json({ error: "Internal server error" });
    }
  };
}
