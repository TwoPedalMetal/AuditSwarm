// Saved runs: codes, save/update/load, write-token protection, featuring, deleting, and the
// function's password gate. Uses an in-memory store, so no Netlify account is needed.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { newCode, normalizeCode, formatCode, saveRun, getRun, setFeatured, listFeatured, deleteRun, MAX_RUN_BYTES } from "../web/netlify/lib/runs.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PASSWORD = "test-password-runs";

function memoryStore() {
  const m = new Map();
  return {
    m,
    async get(k) {
      return m.has(k) ? JSON.parse(m.get(k)) : null;
    },
    async setJSON(k, v) {
      m.set(k, JSON.stringify(v));
    },
    async delete(k) {
      m.delete(k);
    },
  };
}
const RUN = {
  sample: { id: "coquina-bay-dental", label: "Coquina Bay Dental", fictional: true },
  swarm: { findings: [{ control_id: "5.2", status: "met" }], summary: { cost_usd: 1.2 }, score: { agreement: { pct: 87.5 } } },
  baseline: null,
};

test("codes are 12 Crockford base32 characters and typed variants normalize", () => {
  const c = newCode();
  assert.match(c, /^[0-9A-HJKMNP-TV-Z]{12}$/);
  assert.equal(normalizeCode(formatCode(c).toLowerCase()), c);
  assert.equal(normalizeCode("abcd-efgh-jkmo"), "ABCDEFGHJKM0");
  for (const bad of ["", "short", "../../etc/passwd", "ABCD-EFGH-JKMU", null, 42]) assert.equal(normalizeCode(bad), null);
});

test("save, load, update with the token, and refuse updates without it", async () => {
  const s = memoryStore();
  const first = await saveRun(s, { run: RUN });
  assert.equal(first.status, 200);
  const { code, token } = first.data;
  assert.ok(token.length >= 20);
  const stored = [...s.m.values()][0];
  assert.ok(!stored.includes(token), "the write token itself is not stored, only its hash");
  assert.equal(first.data.summary.company, "Coquina Bay Dental");
  assert.equal(first.data.summary.swarm_agreement, 87.5);

  const loaded = await getRun(s, formatCode(code).toLowerCase());
  assert.equal(loaded.status, 200);
  assert.deepEqual(loaded.data.run, RUN);

  const withBaseline = { ...RUN, baseline: { summary: { cost_usd: 0.4 }, score: { agreement: { pct: 75 } } } };
  assert.equal((await saveRun(s, { run: withBaseline, code, token: "wrong" })).status, 403);
  assert.equal((await saveRun(s, { run: withBaseline, code })).status, 403);
  const upd = await saveRun(s, { run: withBaseline, code, token });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.code, code);
  assert.equal(upd.data.summary.has_baseline, true);
  assert.equal(upd.data.summary.cost_usd, 1.6);
  assert.equal((await saveRun(s, { run: RUN, code: "ZZZZZZZZZZZZ", token })).status, 404);
});

test("rejects invalid and oversized runs", async () => {
  const s = memoryStore();
  assert.equal((await saveRun(s, {})).status, 400);
  assert.equal((await saveRun(s, { run: [] })).status, 400);
  assert.equal((await saveRun(s, { run: { swarm: { pad: "x".repeat(MAX_RUN_BYTES) } } })).status, 413);
  assert.equal((await getRun(s, "nope")).status, 400);
  assert.equal((await getRun(s, "ABCDEFGHJKM0")).status, 404);
});

test("featured list: add, list with summaries, remove; delete also un-features", async () => {
  const s = memoryStore();
  const { code } = (await saveRun(s, { run: RUN })).data;
  assert.equal((await setFeatured(s, "ABCDEFGHJKM0", true)).status, 404);
  await setFeatured(s, code, true);
  await setFeatured(s, code, true); // idempotent
  let list = (await listFeatured(s)).data.runs;
  assert.equal(list.length, 1);
  assert.equal(list[0].summary.company, "Coquina Bay Dental");
  assert.ok(!("run" in list[0]), "lists carry summaries only");
  assert.equal((await getRun(s, code)).data.featured, true);
  await deleteRun(s, code);
  list = (await listFeatured(s)).data.runs;
  assert.equal(list.length, 0);
  assert.equal((await getRun(s, code)).status, 404);
});

test("runs function: GET is public, writes need the password", async (t) => {
  execFileSync("npm", ["--prefix", "web", "run", "team"], { cwd: ROOT, stdio: "pipe" });
  process.env.APP_PASSWORD = PASSWORD;
  const mod = await import("../web/netlify/functions/runs.mjs");
  const s = memoryStore();
  mod.setStoreForTests(s);
  const call = (method, action, body, password) =>
    mod.default(
      new Request(`http://x/api/runs/${action}${method === "GET" && body ? `?code=${body}` : ""}`, {
        method,
        headers: { "content-type": "application/json", ...(password ? { "x-app-password": password } : {}) },
        body: method === "POST" ? JSON.stringify(body) : undefined,
      })
    );
  assert.equal((await call("POST", "save", { run: RUN })).status, 401);
  assert.equal((await call("POST", "save", { run: RUN }, "wrong")).status, 401);
  const saved = await call("POST", "save", { run: RUN }, PASSWORD);
  assert.equal(saved.status, 200);
  const { code } = await saved.json();
  const got = await call("GET", "get", code);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await call("POST", "feature", { code, featured: true })).status, 401);
  assert.equal((await call("POST", "feature", { code, featured: true }, PASSWORD)).status, 200);
  assert.equal((await (await call("GET", "featured")).json()).runs.length, 1);
  assert.equal((await call("POST", "delete", { code })).status, 401);
  assert.equal((await call("POST", "delete", { code }, PASSWORD)).status, 200);
  assert.equal((await call("GET", "nonsense")).status, 404);
  delete process.env.APP_PASSWORD;
  t.diagnostic("password gate and public reads verified");
});
