import { handler } from "@/lib/api";
import { getSession } from "@/lib/auth";

export default handler({
  GET: async (req, res) => {
    res.status(200).json({ user: getSession(req) });
  },
});
