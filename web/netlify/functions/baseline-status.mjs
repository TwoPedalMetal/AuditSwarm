// POST /api/baseline-status  { job }  ->  { state: "pending" | "running" | "waiting" | "done" | "error", ... }
// Password-gated. A finished or failed job is deleted once it has been read.
import { getStore } from "@netlify/blobs";
import { readRequest, json } from "../lib/claude.mjs";
import { JOB_RE, jobKey } from "../lib/jobs.mjs";

let storeOverride = null;
export const setStoreForTests = (s) => (storeOverride = s);
const store = () => storeOverride || getStore({ name: "auditswarm-jobs", consistency: "strong" });

export default async (req) => {
  const { body, error } = await readRequest(req, { needsKey: false });
  if (error) return error;
  if (typeof body.job !== "string" || !JOB_RE.test(body.job)) return json(400, { error: "Invalid job id." });
  const rec = await store().get(jobKey(body.job), { type: "json" });
  if (!rec) return json(200, { state: "pending" }); // the background function hasn't started yet
  if (rec.state === "done" || rec.state === "error") await store().delete(jobKey(body.job));
  return json(200, rec);
};

export const config = { path: "/api/baseline-status" };
