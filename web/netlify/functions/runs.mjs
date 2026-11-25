// Saved runs (Netlify Blobs). No model calls.
//   GET  /api/runs/get?code=XXXX-XXXX-XXXX     public: anyone with the code can view the run
//   GET  /api/runs/featured                    public: example runs listed for reviewers
//   POST /api/runs/save    { run, code?, token? }   password; returns { code, token }
//   POST /api/runs/feature { code, featured }       password
//   POST /api/runs/delete  { code }                 password
// See netlify/lib/runs.mjs for the storage rules and security notes.
import { getStore } from "@netlify/blobs";
import { readRequest, json } from "../lib/claude.mjs";
import { MAX_RUN_BYTES, saveRun, getRun, deleteRun, setFeatured, listFeatured } from "../lib/runs.mjs";

// Tests replace the store with an in-memory one.
let storeOverride = null;
export const setStoreForTests = (s) => (storeOverride = s);
const store = () => storeOverride || getStore({ name: "auditswarm-runs", consistency: "strong" });

const reply = (r) => (r.error ? json(r.status, { error: r.error }) : json(r.status, r.data));

export default async (req) => {
  const action = new URL(req.url).pathname.split("/").pop();
  try {
    if (req.method === "GET") {
      if (action === "get") return reply(await getRun(store(), new URL(req.url).searchParams.get("code")));
      if (action === "featured") return reply(await listFeatured(store()));
      return json(404, { error: "Unknown endpoint." });
    }
    if (!["save", "feature", "delete"].includes(action)) return json(404, { error: "Unknown endpoint." });
    const { body, error } = await readRequest(req, { needsKey: false, maxBytes: MAX_RUN_BYTES + 10_000 });
    if (error) return error;
    if (action === "save") return reply(await saveRun(store(), body));
    if (action === "feature") return reply(await setFeatured(store(), body.code, body.featured === true));
    return reply(await deleteRun(store(), body.code));
  } catch (err) {
    // Log the failure class only; never the run contents.
    console.error(`[runs/${action}] ${err?.constructor?.name || "Error"}`);
    return json(500, { error: "Saved-run storage is unavailable right now." });
  }
};

export const config = { path: "/api/runs/:action" };
