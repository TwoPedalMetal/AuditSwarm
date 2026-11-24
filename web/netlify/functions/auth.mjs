// POST /api/auth  {}  ->  { ok: true }
// No model call: lets the browser check the shared password (and the server configuration)
// before it starts a run.
import { readRequest, json } from "../lib/claude.mjs";

export default async (req) => {
  const { error } = await readRequest(req);
  if (error) return error;
  return json(200, { ok: true });
};

export const config = { path: "/api/auth" };
