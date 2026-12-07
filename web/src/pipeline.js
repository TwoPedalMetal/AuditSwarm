// Browser-driven pipeline (see web/API.md, "Pipeline"). Every Claude call is a Netlify Function;
// this file only decides what to send, in which order, and merges the results in code.
//
// Security-relevant design choices:
// - Statuses can only get weaker after the assessor (citation check, verifier, contradictions):
//   no later step, and no model, can upgrade a control.
// - The verifier never sees the assessor's rationale (claims carry quote + source only), so it
//   judges the evidence, not the argument.
// - Model output is treated as untrusted data: statuses are coerced to the known enum and every
//   string is coerced to a string before the UI renders it (as text).
import { streamStage, postJson, ApiError, runBackgroundJob } from "./api.js";
import { createPool, withRetry, abortError } from "./pool.js";
import { applyCitationCheck, normalize } from "../shared/citations.mjs";
import { estimateCost } from "../shared/pricing.mjs";

export const STATUSES = ["met", "partial", "not_evidenced", "missing"];
export const STRENGTH = { met: 3, partial: 2, not_evidenced: 1, missing: 0 };
const CONFIDENCE = ["high", "medium", "low"];
const SEVERITY = ["high", "medium", "low"];

// One pool for the whole page, so a swarm and a baseline running together share the 4-call cap.
const sharedPool = createPool(4);

const str = (v, max = 4000) => (typeof v === "string" ? v : v == null ? "" : String(v)).slice(0, max);
const strList = (v) => (Array.isArray(v) ? v.map((x) => str(x, 40)).filter(Boolean) : []);

function isFatal(err) {
  return err?.name === "AbortError" || (err instanceof ApiError && (err.code === "password_required" || err.status === 401));
}

export function emptyUsage() {
  return { input: 0, cache_read: 0, cache_write: 0, output: 0 };
}
function cleanUsage(u) {
  const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  return { input: n(u?.input), cache_read: n(u?.cache_read), cache_write: n(u?.cache_write), output: n(u?.output) };
}

// ---------- run state, emitted to the UI as snapshots ----------

function createTracker(kind, onEvent) {
  const state = { kind, phase: "starting", startedAt: Date.now(), endedAt: null, calls: {}, domains: {}, notes: [], error: "" };
  const emit = (type, extra = {}) => onEvent?.({ type, ...extra }, structuredClone(state));
  return { state, emit, fatal: null };
}

// Runs one agent call through the shared pool with retries, recording everything the run
// summary needs. Returns result.data.
// runner(path, body, opts) defaults to streamStage; the baseline passes a background-job runner.
async function callAgent(tracker, key, { stage, path, body, agent, domain = "", signal, pool = sharedPool, runner = streamStage }) {
  const rec = {
    key, stage, domain,
    agent: agent?.name || stage,
    persona: agent?.persona || "",
    title: agent?.title || "",
    model: "", tier: agent?.model || "", fast: false, effort: "",
    status: "queued", retries: 0, output_tokens: 0, usage: null, ms: 0, error: "",
  };
  tracker.state.calls[key] = rec;
  tracker.emit("call", { key });
  let t0 = 0;
  try {
    const result = await withRetry(
      () =>
        pool(() => {
          if (!t0) t0 = Date.now();
          rec.status = "running";
          rec.output_tokens = 0;
          tracker.emit("call", { key });
          return runner(path, body, {
            signal,
            onProgress: (n) => {
              rec.output_tokens = n;
              tracker.emit("progress", { key });
            },
            onNote: (note) => {
              rec.error = str(note, 300);
              tracker.emit("call", { key });
            },
          });
        }, signal),
      {
        signal,
        onRetry: ({ attempt, delay, error }) => {
          rec.retries = attempt;
          rec.status = "retrying";
          rec.error = `${str(error.message, 300)} (retry ${attempt} in ${Math.round(delay / 100) / 10}s)`;
          tracker.emit("call", { key });
        },
      }
    );
    rec.status = "done";
    rec.error = "";
    rec.ms = Date.now() - t0;
    rec.model = str(result.model, 80);
    rec.tier = str(result.tier, 20) || rec.tier;
    rec.fast = Boolean(result.fast);
    rec.effort = str(result.effort, 20);
    rec.usage = cleanUsage(result.usage);
    if (result.server_attempts > 1) rec.retries = Math.max(rec.retries, result.server_attempts - 1);
    rec.output_tokens = rec.usage.output || rec.output_tokens;
    tracker.emit("call", { key });
    return result.data && typeof result.data === "object" ? result.data : {};
  } catch (err) {
    rec.status = err?.name === "AbortError" ? "stopped" : "failed";
    rec.error = err?.name === "AbortError" ? "Stopped." : str(err?.message || "Call failed.", 300);
    rec.ms = t0 ? Date.now() - t0 : 0;
    tracker.emit("call", { key });
    throw err;
  }
}

// ---------- findings helpers ----------

// Exactly one finding per expected control, in framework order. Unknown ids are dropped,
// absent ids are filled as "missing" (the server does this too; the browser doesn't rely on it).
export function normalizeFindings(raw, controls) {
  const byId = new Map();
  for (const f of Array.isArray(raw) ? raw : []) {
    const id = str(f?.control_id, 20);
    if (id && !byId.has(id)) byId.set(id, f);
  }
  return controls.map((c) => {
    const f = byId.get(c.id);
    if (!f) {
      return { control_id: c.id, domain: c.domain, status: "missing", evidence_quote: "", source_doc: "", rationale: "No finding was returned for this control.", remediation: "", confidence: "low", server_filled: true };
    }
    return {
      control_id: c.id,
      domain: c.domain,
      status: STATUSES.includes(f.status) ? f.status : "not_evidenced",
      evidence_quote: str(f.evidence_quote, 2000),
      source_doc: str(f.source_doc, 200),
      rationale: str(f.rationale),
      remediation: str(f.remediation),
      confidence: CONFIDENCE.includes(f.confidence) ? f.confidence : "low",
      server_filled: Boolean(f.server_filled),
    };
  });
}

export function normalizeContradictions(raw) {
  return (Array.isArray(raw) ? raw : []).map((c) => ({
    control_ids: strList(c?.control_ids),
    doc_a: str(c?.doc_a, 200), quote_a: str(c?.quote_a, 2000),
    doc_b: str(c?.doc_b, 200), quote_b: str(c?.quote_b, 2000),
    explanation: str(c?.explanation),
    severity: SEVERITY.includes(c?.severity) ? c.severity : "low",
  }));
}

const RISK = ["high", "medium", "low"];
const EFFORT = ["low", "medium", "high"];
export function normalizeFixes(raw) {
  return (Array.isArray(raw) ? raw : [])
    .map((f, i) => ({
      rank: Number.isFinite(Number(f?.rank)) ? Number(f.rank) : i + 1,
      title: str(f?.title, 300),
      control_ids: strList(f?.control_ids),
      why: str(f?.why),
      steps: Array.isArray(f?.steps) ? f.steps.map((s) => str(s, 1000)) : [],
      risk: RISK.includes(f?.risk) ? f.risk : "medium",
      effort: EFFORT.includes(f?.effort) ? f.effort : "medium",
      cost_band: str(f?.cost_band, 40),
      timeframe: str(f?.timeframe, 100),
      owner_role: str(f?.owner_role, 100),
    }))
    .sort((a, b) => a.rank - b.rank);
}

const toClaim = (f) => ({ control_id: f.control_id, status: f.status, evidence_quote: f.evidence_quote, source_doc: f.source_doc });
const forModel = (f) => ({
  control_id: f.control_id, domain: f.domain, status: f.status, evidence_quote: f.evidence_quote,
  source_doc: f.source_doc, rationale: f.rationale, remediation: f.remediation, confidence: f.confidence,
});

export function countStatuses(findings) {
  const out = { met: 0, partial: 0, not_evidenced: 0, missing: 0 };
  for (const f of findings) out[f.status] = (out[f.status] || 0) + 1;
  return out;
}

// A met control becomes partial when a high/medium contradiction undercuts ITS OWN evidence:
// the control must be named in the contradiction and its evidence quote must be one of the two
// contradicting quotes (normalized; either may contain the other). Naming alone isn't enough:
// in the first live run the consistency checker tagged a neighbouring control (6.3 beside 6.5,
// 11.1 beside 11.2) whose evidence was a different, uncontradicted sentence (decision D-020).
// Returns how many changed.
const MIN_OVERLAP = 15;
function quoteOverlaps(evidence, quote) {
  const e = normalize(evidence);
  const q = normalize(quote);
  if (e.length < MIN_OVERLAP || q.length < MIN_OVERLAP) return false;
  return e.includes(q) || q.includes(e);
}
export function applyContradictions(findings, contradictions) {
  let applied = 0;
  const byId = new Map(findings.map((f) => [f.control_id, f]));
  for (const c of contradictions) {
    if (c.severity !== "high" && c.severity !== "medium") continue;
    for (const id of c.control_ids) {
      const f = byId.get(id);
      if (!f || f.status !== "met") continue;
      if (!quoteOverlaps(f.evidence_quote, c.quote_a) && !quoteOverlaps(f.evidence_quote, c.quote_b)) continue;
      f.changes.push({ step: "contradiction", from: "met", to: "partial", reason: `${c.severity} contradiction between ${c.doc_a || "?"} and ${c.doc_b || "?"}: ${c.explanation}` });
      f.status = "partial";
      applied++;
    }
  }
  return applied;
}

// ---------- run summary ----------

export function summarize(state, extras = {}) {
  const calls = Object.values(state.calls);
  const tokensByStage = {};
  const total = emptyUsage();
  let cost = 0;
  let attempts = 0;
  let unbilledFailures = 0;
  for (const c of calls) {
    if (c.status === "queued") continue;
    attempts += 1 + (c.retries || 0);
    if (!c.usage) {
      if (c.status === "failed") unbilledFailures++;
      continue;
    }
    const t = (tokensByStage[c.stage] ||= emptyUsage());
    for (const k of Object.keys(total)) {
      t[k] += c.usage[k];
      total[k] += c.usage[k];
    }
    cost += estimateCost(c.usage, c.tier, { fast: c.fast });
  }
  return {
    duration_ms: (state.endedAt || Date.now()) - state.startedAt,
    calls: attempts,
    logical_calls: calls.length,
    retries: calls.reduce((n, c) => n + (c.retries || 0), 0),
    failed_calls: calls.filter((c) => c.status === "failed").length,
    unbilled_failures: unbilledFailures,
    tokens_by_stage: tokensByStage,
    tokens_total: total,
    cost_usd: cost,
    ...extras,
  };
}

// Re-scores a saved run against the current answer key (no Claude call). Used when a saved run
// is opened, so runs saved before an answer-key correction show current numbers.
export async function rescore(result, signal) {
  if (!result?.sample?.id || !Array.isArray(result.findings)) return result;
  const score = await scoreRun(result.sample, result.findings, result.contradictions || [], signal);
  return score && !score.error ? { ...result, score: { ...score, rescored: true } } : result;
}

async function scoreRun(sample, findings, contradictions, signal) {
  if (!sample?.id) return null;
  try {
    const res = await withRetry(
      () =>
        postJson("/api/score", {
          sample_id: sample.id,
          findings: findings.map(toClaim),
          contradictions: contradictions.map(({ control_ids, doc_a, quote_a, doc_b, quote_b, explanation, severity }) => ({ control_ids, doc_a, quote_a, doc_b, quote_b, explanation, severity })),
        }, { signal }),
      { signal }
    );
    return cleanScore(res);
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    return { error: str(err?.message || "Scoring failed.", 300) };
  }
}

function cleanScore(res) {
  const a = res?.agreement || {};
  return {
    agreement: { matched: Number(a.matched) || 0, total: Number(a.total) || 0, pct: Number(a.pct) || 0 },
    per_control: (Array.isArray(res?.per_control) ? res.per_control : []).map((p) => ({
      control_id: str(p?.control_id, 20), expected: str(p?.expected, 20), also_accept: strList(p?.also_accept).slice(0, 3), got: str(p?.got, 20), match: Boolean(p?.match),
    })),
    flaws: (Array.isArray(res?.flaws) ? res.flaws : []).map((f) => ({
      id: str(f?.id, 80), type: str(f?.type, 80), description: str(f?.description, 1000), detected: Boolean(f?.detected),
    })),
  };
}

function linkSignal(outer) {
  const ctrl = new AbortController();
  if (outer?.aborted) ctrl.abort();
  else outer?.addEventListener("abort", () => ctrl.abort(), { once: true });
  return ctrl;
}

function agentsByRole(team) {
  const agents = team?.agents || [];
  const role = (r) => agents.find((a) => a.role === r) || null;
  return {
    scoping: role("scoping"),
    verifier: role("verifier"),
    consistency: role("consistency"),
    planner: role("planner"),
    report: role("report"),
    assessor: (domain) =>
      agents.find((a) => a.role === "assessor" && a.domain === domain.id) || agents.find((a) => a.name === domain.agent) || { name: domain.agent, persona: domain.label, title: `${domain.label} assessor`, model: "sonnet" },
  };
}

// ---------- the swarm ----------

// documents: cleaned [{name, text}]; team: generated/team.json; sample: the sample object or null.
export async function runSwarm(documents, { team, onEvent, signal, sample = null } = {}) {
  const ctrl = linkSignal(signal);
  const sig = ctrl.signal;
  const tracker = createTracker("swarm", onEvent);
  const { state, emit } = tracker;
  const domains = team.framework.domains;
  const controls = team.framework.controls;
  const roles = agentsByRole(team);
  const setPhase = (phase) => {
    state.phase = phase;
    emit("phase");
  };
  const setDomain = (id, patch) => {
    Object.assign(state.domains[id], patch);
    emit("domain", { domain: id });
  };
  // A fatal error (Stop, or the password stopped working) aborts every other call too.
  const guard = (err) => {
    if (isFatal(err)) {
      if (!tracker.fatal) tracker.fatal = err;
      ctrl.abort();
      throw err;
    }
  };
  for (const d of domains) state.domains[d.id] = { phase: "waiting", docs: [], rejected: 0, downgrades: 0, verify: "pending", error: "" };

  try {
    // Wave 1: scope.
    setPhase("scope");
    let scope = { documents: [], notes: "" };
    try {
      const data = await callAgent(tracker, "scope", { stage: "scope", path: "/api/scope", body: { documents }, agent: roles.scoping, signal: sig });
      scope = {
        documents: (Array.isArray(data.documents) ? data.documents : []).map((d) => ({ name: str(d?.name, 200), summary: str(d?.summary, 1000), domains: strList(d?.domains), control_ids: strList(d?.control_ids) })),
        notes: str(data.notes),
      };
    } catch (err) {
      guard(err);
      state.notes.push("Scoping failed, so every assessor received all documents.");
    }
    const docsFor = (domainId) => {
      const names = new Set(scope.documents.filter((d) => d.domains.includes(domainId)).map((d) => d.name));
      const docs = documents.filter((d) => names.has(d.name));
      return docs.length ? docs : documents;
    };

    // Waves 2 + 3: assess each domain in parallel, then the code-only citation check.
    setPhase("assess");
    const perDomain = await Promise.all(
      domains.map(async (d) => {
        const domainControls = controls.filter((c) => c.domain === d.id);
        const docs = docsFor(d.id);
        setDomain(d.id, { phase: "assessing", docs: docs.map((x) => x.name) });
        try {
          const data = await callAgent(tracker, `assess:${d.id}`, { stage: "assess", path: "/api/assess", body: { domain: d.id, documents: docs }, agent: roles.assessor(d), domain: d.id, signal: sig });
          return { domain: d.id, failed: false, findings: normalizeFindings(data.findings, domainControls) };
        } catch (err) {
          guard(err);
          setDomain(d.id, { phase: "failed", error: str(err?.message, 300) });
          return {
            domain: d.id,
            failed: true,
            findings: domainControls.map((c) => ({ control_id: c.id, domain: c.domain, status: "not_evidenced", evidence_quote: "", source_doc: "", rationale: "assessor failed", remediation: "Re-run the audit for this domain.", confidence: "low", server_filled: false })),
          };
        }
      })
    );

    setPhase("citation");
    let rejected = 0;
    const findingsByDomain = {};
    for (const r of perDomain) {
      if (!r.failed) setDomain(r.domain, { phase: "citation" });
      const checked = applyCitationCheck(r.findings, documents);
      rejected += checked.rejected;
      findingsByDomain[r.domain] = checked.findings.map((f, i) => {
        const original = r.findings[i];
        const changes = [];
        if (f.citation?.ok === false && f.status !== original.status) {
          changes.push({ step: "citation", from: original.status, to: f.status, reason: `Citation rejected: ${f.citation.reason}` });
        }
        return { ...f, assessor_status: original.status, assessor_failed: r.failed, changes, verification: null };
      });
      if (!r.failed) setDomain(r.domain, { rejected: checked.rejected });
    }

    // Wave 4: verify met/partial claims, one call per domain, in parallel.
    setPhase("verify");
    let downgrades = 0;
    await Promise.all(
      perDomain.map(async (r) => {
        const list = findingsByDomain[r.domain];
        if (r.failed) {
          for (const f of list) f.verification = { verdict: "not_verified", reason: "Assessor failed, nothing to verify." };
          setDomain(r.domain, { verify: "skipped" });
          return;
        }
        const claimed = list.filter((f) => f.status === "met" || f.status === "partial");
        for (const f of list) {
          if (claimed.includes(f)) continue;
          f.verification = f.changes.some((c) => c.step === "citation")
            ? { verdict: "not_needed", reason: "The citation check already rejected this claim, so it was not sent to the verifier." }
            : { verdict: "not_needed", reason: "Only met and partial claims are sent to the verifier." };
        }
        if (!claimed.length) {
          setDomain(r.domain, { phase: "done", verify: "skipped" });
          return;
        }
        setDomain(r.domain, { phase: "verifying" });
        const cited = new Set(claimed.map((f) => f.source_doc));
        const docs = documents.filter((d) => cited.has(d.name));
        try {
          const data = await callAgent(tracker, `verify:${r.domain}`, {
            stage: "verify", path: "/api/verify", agent: roles.verifier, domain: r.domain, signal: sig,
            body: { domain: r.domain, documents: docs.length ? docs : documents, claims: claimed.map(toClaim) },
          });
          const verdicts = new Map((Array.isArray(data.verdicts) ? data.verdicts : []).map((v) => [str(v?.control_id, 20), v]));
          let n = 0;
          for (const f of claimed) {
            const v = verdicts.get(f.control_id);
            if (!v) {
              f.verification = { verdict: "not_verified", reason: "The verifier returned no verdict for this control." };
              continue;
            }
            const final = STATUSES.includes(v.final_status) ? v.final_status : f.status;
            const reason = str(v.reason);
            // Downgrade only: never accept a verdict stronger than the claim.
            if (STRENGTH[final] < STRENGTH[f.status]) {
              f.changes.push({ step: "verifier", from: f.status, to: final, reason });
              f.status = final;
              n++;
              f.verification = { verdict: "downgraded", reason };
            } else {
              f.verification = { verdict: "upheld", reason };
            }
          }
          downgrades += n;
          setDomain(r.domain, { phase: "done", verify: "done", downgrades: n });
        } catch (err) {
          guard(err);
          for (const f of claimed) f.verification = { verdict: "not_verified", reason: `Verifier failed: ${str(err?.message, 200)}` };
          setDomain(r.domain, { phase: "done", verify: "failed", error: `Not verified: ${str(err?.message, 200)}` });
        }
      })
    );
    for (const r of perDomain) if (r.failed) setDomain(r.domain, { phase: "failed" });

    const findings = controls.map((c) => findingsByDomain[c.domain].find((f) => f.control_id === c.id));

    // Wave 5: consistency + plan in parallel. Because they run side by side, the planner sees
    // the post-verify statuses and an empty contradictions list (web/API.md lists both).
    setPhase("consistency");
    const [contradictions, fixes] = await Promise.all([
      callAgent(tracker, "consistency", { stage: "consistency", path: "/api/consistency", body: { documents, findings: findings.map(toClaim) }, agent: roles.consistency, signal: sig })
        .then((d) => normalizeContradictions(d.contradictions))
        .catch((err) => {
          guard(err);
          state.notes.push("The consistency check failed, so no contradictions were applied.");
          return [];
        }),
      callAgent(tracker, "plan", { stage: "plan", path: "/api/plan", body: { findings: findings.map(forModel), contradictions: [] }, agent: roles.planner, signal: sig })
        .then((d) => normalizeFixes(d.fixes))
        .catch((err) => {
          guard(err);
          state.notes.push("The gap planner failed, so there are no ranked fixes.");
          return [];
        }),
    ]);
    const contradictionsApplied = applyContradictions(findings, contradictions);

    const counts = countStatuses(findings);
    const stats = {
      controls: findings.length,
      ...counts,
      rejected_citations: rejected,
      downgrades,
      contradictions: contradictions.length,
      contradictions_applied: contradictionsApplied,
      failed_domains: perDomain.filter((r) => r.failed).map((r) => r.domain),
      unverified_domains: Object.entries(state.domains).filter(([, d]) => d.verify === "failed").map(([id]) => id),
    };

    // Wave 6: report. The scorecard is built in code from final statuses, never from this text.
    setPhase("report");
    let report = { executive_summary: "", report_markdown: "" };
    try {
      const data = await callAgent(tracker, "report", {
        stage: "report", path: "/api/report", agent: roles.report, signal: sig,
        body: { company: sample?.label || "Uploaded policy set", fictional: Boolean(sample?.fictional), findings: findings.map(forModel), contradictions, fixes, stats },
      });
      report = { executive_summary: str(data.executive_summary, 20000), report_markdown: str(data.report_markdown, 100000) };
    } catch (err) {
      guard(err);
      report.executive_summary = "_The report writer failed. The scorecard, contradictions and fixes below were built from the audit results._";
      state.notes.push("The report writer failed.");
    }

    setPhase("score");
    const score = await scoreRun(sample, findings, contradictions, sig);
    state.endedAt = Date.now();
    state.phase = "done";
    const summary = summarize(state, { rejected_citations: rejected, downgrades, contradictions: contradictions.length, contradictions_applied: contradictionsApplied });
    const result = { kind: "swarm", sample: sample ? { id: sample.id, label: sample.label, fictional: Boolean(sample.fictional) } : null, documents: documents.map((d) => d.name), scope, findings, contradictions, fixes, report, stats, summary, score, notes: state.notes, calls: Object.values(state.calls) };
    emit("done", { result });
    return result;
  } catch (err) {
    state.endedAt = Date.now();
    const e = tracker.fatal || err;
    state.phase = e?.name === "AbortError" ? "stopped" : "failed";
    state.error = e?.name === "AbortError" ? "Stopped." : str(e?.message || "The run failed.", 300);
    emit("phase");
    throw e;
  }
}

// ---------- the single-call baseline ----------

export async function runBaseline(documents, { team, onEvent, signal, sample = null } = {}) {
  const tracker = createTracker("baseline", onEvent);
  const { state, emit } = tracker;
  const controls = team.framework.controls;
  try {
    state.phase = "baseline";
    emit("phase");
    const data = await callAgent(tracker, "baseline", {
      stage: "baseline", path: "/api/baseline-job", body: { documents }, signal,
      agent: { name: "baseline", persona: "Baseline", title: "Single Opus call", model: "opus" },
      // One call writing all 32 findings doesn't fit a normal function's ~30 s limit, so it runs
      // as a Netlify background job (up to 15 min) and the browser polls for the result.
      runner: (path, body, opts) => runBackgroundJob(path, "/api/baseline-status", body, opts),
    });
    const raw = normalizeFindings(data.findings, controls);
    const contradictions = normalizeContradictions(data.contradictions);
    // Citation check only to count what would fail; the baseline is scored on its RAW statuses,
    // because the citation check is part of the swarm's architecture, not the baseline's.
    const checked = applyCitationCheck(raw, documents);
    const findings = raw.map((f, i) => {
      const c = checked.findings[i];
      return { ...f, citation: c.citation, checked_status: c.status, would_fail: c.status !== f.status };
    });
    const score = await scoreRun(sample, raw, contradictions, signal);
    state.endedAt = Date.now();
    state.phase = "done";
    const call = state.calls.baseline;
    const stats = { controls: raw.length, ...countStatuses(raw), checked_counts: countStatuses(checked.findings), would_fail_citations: checked.rejected, contradictions: contradictions.length };
    const summary = summarize(state, { rejected_citations: 0, would_fail_citations: checked.rejected, downgrades: 0, contradictions: contradictions.length, contradictions_applied: 0, model: call.model, effort: call.effort, fast: call.fast });
    const result = { kind: "baseline", sample: sample ? { id: sample.id, label: sample.label, fictional: Boolean(sample.fictional) } : null, findings, contradictions, stats, summary, score, calls: Object.values(state.calls) };
    emit("done", { result });
    return result;
  } catch (err) {
    state.endedAt = Date.now();
    state.phase = err?.name === "AbortError" ? "stopped" : "failed";
    state.error = err?.name === "AbortError" ? "Stopped." : str(err?.message || "The baseline failed.", 300);
    emit("phase");
    throw err;
  }
}

export { abortError };
