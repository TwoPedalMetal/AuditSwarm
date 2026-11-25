// Saved runs in the browser: calls to /api/runs/* and the list of runs this browser saved.
// Viewing a saved run makes no Claude API calls. The list (codes, summaries and each run's
// write token) lives in localStorage, like simple-suno's history; reads and writes are wrapped
// in try/catch because storage can be unavailable (private mode) and the app must still work.
import { ApiError, postJson } from "./api.js";

const HISTORY_KEY = "auditswarm-saved-runs";
const MAX_HISTORY = 50;
export const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{12}$/;

export const formatCode = (code) => String(code).match(/.{1,4}/g)?.join("-") || "";
export function normalizeCode(input) {
  const s = String(input || "").toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return CODE_RE.test(s) ? s : null;
}
export const runLink = (code) => `${location.origin}/?run=${formatCode(code)}`;

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok) throw new ApiError(typeof data.error === "string" ? data.error : `Request failed (${res.status}).`, { status: res.status });
  return data;
}

export const loadRun = (code) => getJson(`/api/runs/get?code=${encodeURIComponent(code)}`);
export const loadFeatured = () => getJson("/api/runs/featured");
export const featureRun = (code, featured) => postJson("/api/runs/feature", { code, featured });
export const deleteRun = (code) => postJson("/api/runs/delete", { code });

// What gets stored: results and run-board snapshots only. Document text is never included;
// sample documents are re-attached from the app bundle when a saved run is opened.
export function serializeRun(run) {
  return {
    v: 1,
    mode: run.mode,
    sample: run.sample || null,
    document_names: (run.documents || []).map((d) => d.name),
    swarm: run.swarm || null,
    baseline: run.baseline || null,
    swarmSnap: run.swarmSnap || null,
    baselineSnap: run.baselineSnap || null,
  };
}

export async function saveRun(run, saved) {
  const body = { run: serializeRun(run), ...(saved ? { code: saved.code, token: saved.token } : {}) };
  const data = await postJson("/api/runs/save", body);
  remember({ code: data.code, token: data.token, saved_at: data.saved_at, summary: data.summary });
  return data;
}

export function history() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(list) ? list.filter((h) => h && CODE_RE.test(h.code)) : [];
  } catch {
    return [];
  }
}
function writeHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
  } catch {
    /* storage unavailable: the code is still shown on screen */
  }
}
export function remember(item) {
  const prev = history().find((h) => h.code === item.code);
  writeHistory([{ ...prev, ...item }, ...history().filter((h) => h.code !== item.code)]);
}
export function forget(code) {
  writeHistory(history().filter((h) => h.code !== code));
}
export const tokenFor = (code) => history().find((h) => h.code === code)?.token || null;
