// Background baseline job: retries on rate limits, gives up on other errors, stores the result
// for the status endpoint, deletes finished jobs on read, and does nothing without the password.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runJob, readStageResponse, jobKey, MAX_ATTEMPTS } from "../web/netlify/lib/jobs.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PASSWORD = "test-password-jobs";
const JOB = "0123456789abcdef0123456789abcdef";

function memoryStore() {
  const m = new Map();
  const writes = [];
  return {
    m,
    writes,
    async get(k) {
      return m.has(k) ? JSON.parse(m.get(k)) : null;
    },
    async setJSON(k, v) {
      writes.push(v);
      m.set(k, JSON.stringify(v));
    },
    async delete(k) {
      m.delete(k);
    },
  };
}
const ndjson = (...events) => new Response(events.map((e) => JSON.stringify(e)).join("\n") + "\n", { status: 200 });
const RESULT = { type: "result", stage: "baseline", data: { findings: [], contradictions: [] }, usage: { output: 10 } };
const RATE = { type: "error", message: "Rate limited by the Anthropic API.", status: 429, retryable: true, retry_after: 7 };

before(() => {
  execFileSync("npm", ["--prefix", "web", "run", "team"], { cwd: ROOT, stdio: "pipe" });
});

test("readStageResponse returns the final event and reports progress", async () => {
  const seen = [];
  const ev = await readStageResponse(ndjson({ type: "progress", output_tokens: 5 }, RESULT), (n) => seen.push(n));
  assert.equal(ev.type, "result");
  assert.deepEqual(seen, [5]);
  const bad = await readStageResponse(new Response(JSON.stringify({ error: "Password required." }), { status: 401 }));
  assert.equal(bad.type, "error");
  assert.equal(bad.status, 401);
});

test("rate limits are retried with the API's retry-after, then the result is stored", async () => {
  const s = memoryStore();
  const waits = [];
  let calls = 0;
  await runJob(s, JOB, async () => (++calls < 3 ? ndjson(RATE) : ndjson(RESULT)), { sleep: async (ms) => waits.push(ms) });
  assert.equal(calls, 3);
  assert.deepEqual(waits, [10_000, 20_000], "backoff 10 s then 20 s (retry-after 7 s is lower)");
  assert.ok(s.writes.some((w) => w.state === "waiting" && /Retrying in 10 s/.test(w.note)));
  const rec = await s.get(jobKey(JOB));
  assert.equal(rec.state, "done");
  assert.equal(rec.attempts, 3);
  assert.deepEqual(rec.result, RESULT);
});

test("non-retryable errors stop at once; retries stop after the attempt limit", async () => {
  const s = memoryStore();
  let calls = 0;
  await runJob(s, JOB, async () => (calls++, ndjson({ type: "error", message: "Bad request", status: 400, retryable: false })), { sleep: async () => {} });
  assert.equal(calls, 1);
  assert.equal((await s.get(jobKey(JOB))).state, "error");

  const s2 = memoryStore();
  calls = 0;
  await runJob(s2, JOB, async () => (calls++, ndjson(RATE)), { sleep: async () => {} });
  assert.equal(calls, MAX_ATTEMPTS);
  assert.match((await s2.get(jobKey(JOB))).error.message, /Rate limited/);
});

test("status endpoint: pending, then the result once, then gone; password required", async () => {
  process.env.APP_PASSWORD = PASSWORD;
  const mod = await import("../web/netlify/functions/baseline-status.mjs");
  const s = memoryStore();
  mod.setStoreForTests(s);
  const ask = (job, pw = PASSWORD) =>
    mod.default(new Request("http://x/api/baseline-status", { method: "POST", headers: { "x-app-password": pw }, body: JSON.stringify({ job }) }));
  assert.equal((await ask(JOB, "wrong")).status, 401);
  assert.equal((await ask("../../etc")).status, 400);
  assert.equal((await (await ask(JOB)).json()).state, "pending");
  await s.setJSON(jobKey(JOB), { state: "done", result: RESULT });
  assert.deepEqual((await (await ask(JOB)).json()).result, RESULT);
  assert.equal((await (await ask(JOB)).json()).state, "pending", "a finished job is deleted after it is read");
  delete process.env.APP_PASSWORD;
});

test("background function does nothing without the password or a valid job id", async () => {
  process.env.APP_PASSWORD = PASSWORD;
  process.env.ANTHROPIC_API_KEY = "sk-test-not-a-real-key";
  const mod = await import("../web/netlify/functions/baseline-job-background.mjs");
  const s = memoryStore();
  mod.setStoreForTests(s);
  const start = (body, pw) => mod.default(new Request("http://x/api/baseline-job", { method: "POST", headers: { "x-app-password": pw }, body: JSON.stringify(body) }));
  await start({ job: JOB, documents: [{ name: "a.md", text: "x" }] }, "wrong");
  await start({ job: "not-a-job", documents: [{ name: "a.md", text: "x" }] }, PASSWORD);
  assert.equal(s.writes.length, 0, "nothing stored, no API call");
  delete process.env.APP_PASSWORD;
  delete process.env.ANTHROPIC_API_KEY;
});
