// Input cleaning (requests from the browser) and output normalization (model answers).
// Pure functions with no imports from the generated team, so tests can exercise them directly.
//
// Security note: the browser is untrusted. Every array is capped, every string clipped, every
// enum checked, and unknown control IDs dropped, so a crafted request can't blow up prompt size
// or smuggle fields through. Error messages never echo document or finding text.

export const STATUS_LIST = ["met", "partial", "missing", "not_evidenced"];
const LEVELS = ["high", "medium", "low"];
// Strength order from web/API.md: met > partial > not_evidenced > missing.
export const STRENGTH = { met: 3, partial: 2, not_evidenced: 1, missing: 0 };

export const clip = (s, n) => (typeof s === "string" ? s.slice(0, n) : "");
const strList = (a, maxItems, maxChars) =>
  Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, maxItems).map((x) => clip(x, maxChars)) : [];

// ---------- inputs ----------

// Claims: { control_id, status, evidence_quote, source_doc } only — rationale is never accepted,
// so the verifier can't be anchored by the assessor's reasoning.
export function cleanClaims(claims, allowedIds, { max = 64 } = {}) {
  if (!Array.isArray(claims)) return { error: "claims must be an array." };
  const allowed = new Set(allowedIds);
  const seen = new Set();
  const out = [];
  for (const c of claims.slice(0, max * 2)) {
    if (!c || typeof c !== "object" || !allowed.has(c.control_id) || seen.has(c.control_id)) continue;
    if (!STATUS_LIST.includes(c.status)) continue;
    seen.add(c.control_id);
    out.push({
      control_id: c.control_id,
      status: c.status,
      evidence_quote: clip(c.evidence_quote, 1_000),
      source_doc: clip(c.source_doc, 200),
    });
  }
  return { claims: out.slice(0, max) };
}

// Final findings sent to plan/report: claims plus rationale/remediation/confidence.
export function cleanFindings(findings, allowedIds, { max = 64 } = {}) {
  if (!Array.isArray(findings)) return { error: "findings must be an array." };
  const allowed = new Set(allowedIds);
  const seen = new Set();
  const out = [];
  for (const f of findings.slice(0, max * 2)) {
    if (!f || typeof f !== "object" || !allowed.has(f.control_id) || seen.has(f.control_id)) continue;
    if (!STATUS_LIST.includes(f.status)) continue;
    seen.add(f.control_id);
    out.push({
      control_id: f.control_id,
      status: f.status,
      evidence_quote: clip(f.evidence_quote, 1_000),
      source_doc: clip(f.source_doc, 200),
      rationale: clip(f.rationale, 1_000),
      remediation: clip(f.remediation, 1_000),
      confidence: LEVELS.includes(f.confidence) ? f.confidence : "low",
    });
  }
  return { findings: out.slice(0, max) };
}

export function cleanContradictions(list, allowedIds, { max = 40 } = {}) {
  if (list == null) return { contradictions: [] };
  if (!Array.isArray(list)) return { error: "contradictions must be an array." };
  const allowed = new Set(allowedIds);
  return {
    contradictions: list
      .filter((c) => c && typeof c === "object")
      .slice(0, max)
      .map((c) => ({
        control_ids: strList(c.control_ids, 16, 16).filter((id) => allowed.has(id)),
        doc_a: clip(c.doc_a, 200),
        quote_a: clip(c.quote_a, 1_000),
        doc_b: clip(c.doc_b, 200),
        quote_b: clip(c.quote_b, 1_000),
        explanation: clip(c.explanation, 1_000),
        severity: LEVELS.includes(c.severity) ? c.severity : "low",
      })),
  };
}

export function cleanFixes(list, allowedIds, { max = 40 } = {}) {
  if (list == null) return { fixes: [] };
  if (!Array.isArray(list)) return { error: "fixes must be an array." };
  const allowed = new Set(allowedIds);
  return {
    fixes: list
      .filter((f) => f && typeof f === "object")
      .slice(0, max)
      .map((f, i) => ({
        rank: Number.isInteger(f.rank) ? f.rank : i + 1,
        title: clip(f.title, 300),
        control_ids: strList(f.control_ids, 32, 16).filter((id) => allowed.has(id)),
        why: clip(f.why, 1_000),
        steps: strList(f.steps, 12, 500),
        risk: clip(f.risk, 20),
        effort: clip(f.effort, 20),
        cost_band: clip(f.cost_band, 40),
        timeframe: clip(f.timeframe, 60),
        owner_role: clip(f.owner_role, 120),
      })),
  };
}

// Run statistics for the report: a flat object of numbers/short strings/booleans only.
export function cleanStats(stats) {
  const out = {};
  if (!stats || typeof stats !== "object" || Array.isArray(stats)) return out;
  for (const [k, v] of Object.entries(stats).slice(0, 40)) {
    const key = clip(k, 60);
    if (typeof v === "number" && Number.isFinite(v)) out[key] = v;
    else if (typeof v === "boolean") out[key] = v;
    else if (typeof v === "string") out[key] = clip(v, 200);
  }
  return out;
}

// ---------- outputs ----------

const filled = (control_id) => ({
  control_id,
  status: "missing",
  evidence_quote: "",
  source_doc: "",
  rationale: "No finding was returned for this safeguard, so the server recorded it as missing.",
  remediation: "Re-run the assessment or review this safeguard by hand.",
  confidence: "low",
  server_filled: true,
});

// Exactly one finding per expected control, in expected order: unknown IDs dropped, duplicates
// dropped (first wins), absent IDs filled as missing with server_filled: true.
export function normalizeFindings(findings, expectedIds) {
  const byId = new Map();
  for (const f of Array.isArray(findings) ? findings : []) {
    const id = typeof f?.control_id === "string" ? f.control_id.trim() : "";
    if (expectedIds.includes(id) && !byId.has(id)) byId.set(id, { ...f, control_id: id });
  }
  return expectedIds.map((id) => byId.get(id) || filled(id));
}

// Verdicts only for the claims sent, one each; final_status never stronger than the claim.
// verdict is derived from the statuses so it can't disagree with them.
export function normalizeVerdicts(verdicts, claims) {
  const byId = new Map();
  for (const v of Array.isArray(verdicts) ? verdicts : []) {
    if (v && typeof v.control_id === "string" && !byId.has(v.control_id)) byId.set(v.control_id, v);
  }
  return claims.map((c) => {
    const v = byId.get(c.control_id);
    if (!v) {
      return {
        control_id: c.control_id,
        verdict: "upheld",
        final_status: c.status,
        reason: "The verifier returned no verdict for this claim; the claimed status is kept but unverified.",
        server_filled: true,
      };
    }
    let final = STATUS_LIST.includes(v.final_status) ? v.final_status : c.status;
    if (STRENGTH[final] > STRENGTH[c.status]) final = c.status; // never upgrade
    return {
      control_id: c.control_id,
      verdict: STRENGTH[final] < STRENGTH[c.status] ? "downgraded" : "upheld",
      final_status: final,
      reason: typeof v.reason === "string" ? v.reason : "",
    };
  });
}

export function normalizeContradictions(list, allowedIds) {
  const allowed = new Set(allowedIds);
  return (Array.isArray(list) ? list : []).map((c) => ({
    ...c,
    control_ids: [...new Set((c.control_ids || []).filter((id) => allowed.has(id)))],
  }));
}

// Scope: only documents that were sent (deduped), only known domains and control IDs.
export function normalizeScope(data, docNames, domainIds, controlIds) {
  const names = new Set(docNames);
  const domains = new Set(domainIds);
  const ids = new Set(controlIds);
  const seen = new Set();
  const documents = [];
  for (const d of data?.documents || []) {
    if (!names.has(d.name) || seen.has(d.name)) continue;
    seen.add(d.name);
    documents.push({
      name: d.name,
      summary: d.summary || "",
      domains: [...new Set((d.domains || []).filter((x) => domains.has(x)))],
      control_ids: [...new Set((d.control_ids || []).filter((x) => ids.has(x)))],
    });
  }
  return { documents, notes: data?.notes || "" };
}

// Plan: ranks renumbered 1..n in the model's rank order; unknown control IDs dropped.
export function normalizePlan(data, controlIds) {
  const ids = new Set(controlIds);
  const fixes = [...(data?.fixes || [])]
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
    .map((f, i) => ({ ...f, rank: i + 1, control_ids: [...new Set((f.control_ids || []).filter((x) => ids.has(x)))] }));
  return { fixes };
}
