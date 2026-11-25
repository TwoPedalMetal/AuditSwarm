// Saved runs: finished audits stored in Netlify Blobs under a retrieval code, so a run that cost
// API tokens can be reviewed again later, from any device, without new API calls.
// Pattern from simple-suno: a random 12-character code (60 bits), shown as XXXX-XXXX-XXXX.
//
// Security decisions (see docs/decision-log.md D-018):
// - Runs are stored as plain JSON, readable by anyone who holds the code (an unlisted link).
//   That's acceptable because the app's samples are fictional; runs on uploaded policies are
//   saved only when the user ticks "Save this run". Results never include full document text,
//   only document names and the short verbatim quotes in findings.
// - Saving, featuring and deleting need APP_PASSWORD. Overwriting a run (e.g. adding the
//   baseline later) also needs the run's write token, which only the saving browser holds;
//   the server stores just its SHA-256 hash.
// - Codes are validated against a strict pattern before any store lookup, so a code can't be
//   used to reach other blob keys.
// The store is passed in, so tests run against an in-memory store.
import crypto from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U
const CODE_LEN = 12;
export const MAX_RUN_BYTES = 3_000_000; // well under Netlify's 6 MB buffered request limit
export const MAX_FEATURED = 20;
const FEATURED_KEY = "featured";
const runKey = (code) => `runs/${code}`;

export function newCode(rand = crypto.randomBytes) {
  const bytes = rand(CODE_LEN);
  let out = "";
  for (let i = 0; i < CODE_LEN; i++) out += ALPHABET[bytes[i] % 32]; // 256 % 32 == 0: unbiased
  return out;
}

// Accepts typed codes ("abcd-efgh-jkmn", lower case, O for 0, I/L for 1); returns null if invalid.
export function normalizeCode(input) {
  if (typeof input !== "string") return null;
  const s = input.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return new RegExp(`^[${ALPHABET}]{${CODE_LEN}}$`).test(s) ? s : null;
}

export const formatCode = (code) => code.match(/.{1,4}/g).join("-");
const sha256 = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const sameHash = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);

// One-line description used in run lists (computed server-side so lists stay small).
export function summarize(run) {
  const swarm = run?.swarm || {};
  const baseline = run?.baseline || null;
  return {
    company: str(run?.sample?.label, 120) || "Uploaded policy set",
    sample_id: str(run?.sample?.id, 80) || null,
    fictional: Boolean(run?.sample?.fictional),
    has_baseline: Boolean(baseline),
    swarm_agreement: num(swarm?.score?.agreement?.pct),
    baseline_agreement: num(baseline?.score?.agreement?.pct),
    cost_usd: num(swarm?.summary?.cost_usd) !== null ? (num(swarm.summary.cost_usd) || 0) + (num(baseline?.summary?.cost_usd) || 0) : null,
  };
}

// Validates and stores a run. body: { run, code?, token? }. Returns { code, token, saved_at }.
export async function saveRun(store, body, { now = () => new Date(), rand = crypto.randomBytes } = {}) {
  const run = body?.run;
  if (!run || typeof run !== "object" || Array.isArray(run) || !run.swarm || typeof run.swarm !== "object") {
    return { status: 400, error: "run.swarm is required." };
  }
  const json = JSON.stringify(run);
  if (Buffer.byteLength(json) > MAX_RUN_BYTES) return { status: 413, error: "This run is too large to save." };

  let code = null;
  let token = null;
  let created_at = now().toISOString();
  if (body.code !== undefined && body.code !== null) {
    code = normalizeCode(body.code);
    if (!code) return { status: 400, error: "Invalid run code." };
    const existing = await store.get(runKey(code), { type: "json" });
    if (!existing) return { status: 404, error: "No saved run with that code." };
    if (typeof body.token !== "string" || !sameHash(sha256(body.token), existing.token_hash || "")) {
      return { status: 403, error: "Only the browser that saved this run can update it." };
    }
    token = body.token;
    created_at = existing.created_at || created_at;
  } else {
    code = newCode(rand);
    token = rand(24).toString("base64url");
  }
  const saved_at = now().toISOString();
  const record = { v: 1, code, created_at, saved_at, token_hash: sha256(token), summary: summarize(run), run };
  await store.setJSON(runKey(code), record);
  return { status: 200, data: { code, token, created_at, saved_at, summary: record.summary } };
}

export async function getRun(store, rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return { status: 400, error: "Run codes look like XXXX-XXXX-XXXX." };
  const rec = await store.get(runKey(code), { type: "json" });
  if (!rec) return { status: 404, error: "No saved run with that code." };
  const featured = await getFeaturedCodes(store);
  return { status: 200, data: { code, created_at: rec.created_at, saved_at: rec.saved_at, summary: rec.summary, featured: featured.includes(code), run: rec.run } };
}

export async function deleteRun(store, rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return { status: 400, error: "Invalid run code." };
  await store.delete(runKey(code));
  await setFeatured(store, code, false);
  return { status: 200, data: { deleted: code } };
}

async function getFeaturedCodes(store) {
  const list = await store.get(FEATURED_KEY, { type: "json" });
  return Array.isArray(list) ? list.filter((c) => normalizeCode(c) === c) : [];
}

// Featured runs are the example runs listed on the landing page for reviewers.
export async function setFeatured(store, rawCode, featured) {
  const code = normalizeCode(rawCode);
  if (!code) return { status: 400, error: "Invalid run code." };
  let list = await getFeaturedCodes(store);
  if (featured) {
    if (!(await store.get(runKey(code), { type: "json" }))) return { status: 404, error: "No saved run with that code." };
    if (!list.includes(code)) {
      if (list.length >= MAX_FEATURED) return { status: 400, error: `At most ${MAX_FEATURED} featured runs.` };
      list = [...list, code];
    }
  } else {
    list = list.filter((c) => c !== code);
  }
  await store.setJSON(FEATURED_KEY, list);
  return { status: 200, data: { code, featured: Boolean(featured) } };
}

export async function listFeatured(store) {
  const out = [];
  for (const code of await getFeaturedCodes(store)) {
    const rec = await store.get(runKey(code), { type: "json" });
    if (rec) out.push({ code, created_at: rec.created_at, saved_at: rec.saved_at, summary: rec.summary });
  }
  return { status: 200, data: { runs: out } };
}
