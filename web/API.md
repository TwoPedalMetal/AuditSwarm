# AuditSwarm web API and data contracts

This file is the contract between the browser (`web/src/`) and the Netlify Functions
(`web/netlify/`). Change both sides together.

## Generated files (written by `web/scripts/build-team.mjs`, git-ignored)

| File | Who imports it | Contains | Must NOT contain |
|---|---|---|---|
| `web/src/generated/team.json` | browser | agent names, personas, titles, models, colors, voice/style, role, domain; framework domains + controls (id, domain, summary); statuses; limits; sample companies (label, fictional flag, documents) | system prompts, skill text, knowledge files, answer key |
| `web/netlify/lib/generated/team-server.json` | functions only | shared prompt block, per-agent system prompts, baseline system prompt | answer key |
| `web/netlify/lib/generated/answer-key.json` | `score.mjs` only | copy of `eval/answer-key.json` | — |

`team.json` shape:

```json
{
  "agents": [{ "name": "identity-access-assessor", "persona": "Priya", "title": "Identity & Access Assessor",
               "model": "sonnet", "color": "blue", "role": "assessor", "domain": "identity-access",
               "voice": "...", "style": "...", "description": "..." }],
  "framework": { "name": "...", "source_url": "...", "license_note": "...",
                 "domains": [{ "id": "identity-access", "label": "Identity & access", "agent": "identity-access-assessor" }],
                 "controls": [{ "id": "5.2", "domain": "identity-access", "summary": "..." }] },
  "statuses": ["met", "partial", "missing", "not_evidenced"],
  "samples": [{ "id": "coquina-bay-dental", "label": "Coquina Bay Dental (fictional)", "fictional": true,
                "description": "...", "documents": [{ "name": "01-information-security-policy.md", "text": "..." }] }]
}
```

`role` is one of `orchestrator`, `scoping`, `assessor`, `verifier`, `consistency`, `planner`,
`report`, `meta`. Source of truth for controls: `framework/cis-ig1-scope.json`.

## Shared modules (`web/shared/`, imported by both sides, no dependencies)

- `limits.mjs` — `LIMITS`, `cleanDocuments(documents)` (servers re-validate every request).
- `citations.mjs` — `normalize`, `checkCitation`, `applyCitationCheck(findings, documents)` (wave 3).
- `pricing.mjs` — `PRICES`, `estimateCost(usage, tier, {fast})`.

## Common types

```
Document  = { name: string, text: string }
Status    = "met" | "partial" | "missing" | "not_evidenced"
Finding   = { control_id, status: Status, evidence_quote: string (verbatim, "" if missing),
              source_doc: string ("" if missing), rationale, remediation,
              confidence: "high" | "medium" | "low" }
Claim     = { control_id, status, evidence_quote, source_doc }          // no rationale: verifier independence
Verdict   = { control_id, verdict: "upheld" | "downgraded", final_status: Status, reason }
Contradiction = { control_ids: string[], doc_a, quote_a, doc_b, quote_b, explanation,
                  severity: "high" | "medium" | "low" }
Fix       = { rank: number, title, control_ids: string[], why, steps: string[],
              risk: "high" | "medium" | "low", effort: "low" | "medium" | "high",
              cost_band: "under $500" | "$500–$2,500" | "$2,500–$10,000" | "over $10,000",
              timeframe, owner_role }
Usage     = { input, cache_read, cache_write, output }                  // token counts
```

Status strength (for "downgrade only"): `met` > `partial` > `not_evidenced` > `missing`.

## Requests

Every endpoint is `POST`, JSON body, header `x-app-password`. Functions fail closed: if
`ANTHROPIC_API_KEY` or `APP_PASSWORD` is unset they return 500 and make no API call. Pre-call
errors are plain JSON `{ error, code? }` with HTTP status: 400 invalid input, 401
`code: "password_required"`, 405, 413 too large, 500 misconfigured.

Agent endpoints (`scope`, `assess`, `verify`, `consistency`, `plan`, `report`, `baseline`)
answer `200` with an NDJSON stream (`application/x-ndjson`), one JSON object per line:

```
{"type":"progress","output_tokens":812}            // about once a second while the model works
{"type":"result","stage":"assess","agent":"identity-access-assessor","model":"claude-sonnet-5-5","effort":"low",
 "tier":"sonnet","fast":false,"usage":{...Usage},"data":{...}}
{"type":"error","message":"...","status":429,"retryable":true,"retry_after":3}
```

The browser retries an `error` with `retryable: true` (429, 529, 503, connection errors) with
exponential backoff and jitter, honoring `retry_after`; HTTP 429/502/503/529 responses are
retried the same way. Timeouts are not retried. Concurrency cap: 4 calls in flight.

| Path | Body | `data` in the result |
|---|---|---|
| `/api/auth` | `{}` | plain JSON `{ ok: true }` (no model call; checks the password) |
| `/api/scope` | `{ documents }` | `{ documents: [{ name, summary, domains: [domainId], control_ids: [] }], notes }` |
| `/api/assess` | `{ domain, documents }` | `{ findings: Finding[] }` — server keeps exactly one finding per control in the domain; unknown ids dropped; absent ids added as `missing` with `server_filled: true` |
| `/api/verify` | `{ domain, documents, claims: Claim[] }` | `{ verdicts: Verdict[] }` — server forces `final_status` to never be stronger than the claim |
| `/api/consistency` | `{ documents, findings: Claim[] }` | `{ contradictions: Contradiction[] }` |
| `/api/plan` | `{ findings: Finding[] (post-verify statuses), contradictions: [] }` (runs in parallel with consistency, so contradictions are empty; the report reconciles) | `{ fixes: Fix[] }` |
| `/api/report` | `{ company, fictional, findings, contradictions, fixes, stats }` | `{ executive_summary, report_markdown }` |
| `/api/baseline-job` | `{ job, documents }` (job: 32 hex chars from the browser) | background function: `202` at once, no body. Runs the baseline (with retries on 429/529, up to ~13 min) and stores the `result` event under the job id |
| `/api/baseline-status` | `{ job }` | plain JSON: `{ state: "pending" \| "running" \| "waiting" \| "done" \| "error", output_tokens?, note?, result?, error? }`; a finished job is deleted once read |
| `/api/baseline` | `{ documents }` (synchronous version, kept for small inputs and tests) | `{ findings: Finding[] (all 32 controls), contradictions: Contradiction[] }` |
| `/api/score` | `{ sample_id, findings: [{control_id, status, evidence_quote, source_doc}], contradictions }` | plain JSON (no model call): `{ agreement: { matched, total, pct }, per_control: [{ control_id, expected, got, match }], flaws: [{ id, type, description, detected }] }` |

## Saved runs (`/api/runs/*`, Netlify Blobs, no model calls)

| Method + path | Auth | Body / query | Response |
|---|---|---|---|
| `GET /api/runs/get?code=XXXX-XXXX-XXXX` | none (the code is the capability) | — | `{ code, created_at, saved_at, summary, featured, run }` |
| `GET /api/runs/featured` | none | — | `{ runs: [{ code, saved_at, summary }] }` |
| `POST /api/runs/save` | password | `{ run, code?, token? }` (code + token update an existing run) | `{ code, token, saved_at, summary }` |
| `POST /api/runs/feature` | password | `{ code, featured }` | `{ code, featured }` |
| `POST /api/runs/delete` | password | `{ code }` | `{ deleted }` |

`run` = `{ v, mode, sample, document_names, swarm, baseline, swarmSnap, baselineSnap }`, at most
3 MB, never document text. Codes are 12 Crockford base32 characters (60 bits). The server stores
only a SHA-256 hash of each run's write token. Storage rules: `web/netlify/lib/runs.mjs`.

## Pipeline (browser-driven, `web/src/pipeline.js`)

1. **Scope** — `scoping-lead` maps documents to domains.
2. **Assess** — 8 assessors in parallel, each gets the documents scoped to its domain (all
   documents if scoping mapped none).
3. **Citation check** — code only (`applyCitationCheck`); failures become `not_evidenced`.
4. **Verify** — `evidence-verifier`, one call per domain with `met`/`partial` claims, in parallel.
   Gets claims + source documents, never the assessor's rationale.
5. **Consistency + plan** — in parallel. Code then applies contradictions: a `met` control named in a
   `high`/`medium` contradiction becomes `partial` only if its own evidence quote is one of the two
   contradicting quotes (D-020).
6. **Report** — `report-writer`. The scorecard table is built by code from final statuses, so no
   model can change a status in the report.

Every report and export carries "Draft for human review – not an attestation". Sample data
shows "Fictional company". Nothing server-side stores or logs document text.
