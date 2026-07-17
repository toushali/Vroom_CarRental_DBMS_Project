import { handler } from "@/lib/api";
import { clearAuthCookie } from "@/lib/auth";

export default handler({
  POST: async (_req, res) => {
    clearAuthCookie(res);
    res.status(200).json({ ok: true });
  },
});
