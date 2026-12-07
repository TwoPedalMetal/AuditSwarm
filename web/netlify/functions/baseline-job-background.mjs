// POST /api/baseline-job  { job, documents }   (Netlify background function: answers 202 at
// once and may run up to 15 minutes). Runs the single-call baseline with a long deadline and
// retries on rate limits, then stores the result for /api/baseline-status.
// A request that fails the checks (password, size, configuration) runs nothing and writes
// nothing: storage is never written without the password. The browser's status poll then
// reports that the job never started.
import { getStore } from "@netlify/blobs";
import { readRequest } from "../lib/claude.mjs";
import { baselineResponse } from "./baseline.mjs";
import { JOB_RE, jobKey, runJob, JOB_BUDGET_MS } from "../lib/jobs.mjs";

let storeOverride = null;
export const setStoreForTests = (s) => (storeOverride = s);
const store = () => storeOverride || getStore({ name: "auditswarm-jobs", consistency: "strong" });

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return;
  const id = typeof body.job === "string" && JOB_RE.test(body.job) ? body.job : null;
  if (!id) return;
  try {
    // Each attempt gets the job's remaining time (at least a minute).
    const started = Date.now();
    await runJob(store(), id, () => baselineResponse(body, { deadlineMs: Math.max(60_000, JOB_BUDGET_MS - (Date.now() - started)) }));
  } catch (err) {
    console.error(`[baseline-job] ${err?.constructor?.name || "Error"}`);
    await store().setJSON(jobKey(id), { state: "error", error: { message: "The baseline job failed on the server.", status: 500 } });
  }
};

export const config = { path: "/api/baseline-job" };
