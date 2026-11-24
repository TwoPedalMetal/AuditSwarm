# AuditSwarm agent roster

Source of truth for who is on the team, which model each runs on, and which skills each one preloads. Agent files live in `.claude/agents/`, skills in `.claude/skills/`, per-agent notes in `knowledge/<agent-name>/`. `npm run check` (via `scripts/validate_team.py`) enforces the names, models, tools and wiring below.

## Agents (15)

| Agent | Name | Model | Tools | Wave | Job | Output |
|---|---|---|---|---|---|---|
| `orchestrator` | Iris | opus | Agent, Read, Glob, Grep, Write, Bash | all | Runs the six waves, launches parallel agents, applies the downgrade rules, writes the run log | Files in `deliverables/<company>/<date>/` |
| `scoping-lead` | Theo | sonnet | Read, Grep, Glob | 1 | Maps each document to domains and safeguard IDs | `{ documents, notes }` |
| `identity-access-assessor` | Priya | sonnet | Read, Grep, Glob | 2 | 5.2, 5.3, 5.4, 6.2, 6.3, 6.5 | `{ findings, handoffs }` |
| `asset-inventory-assessor` | Hank | sonnet | Read, Grep, Glob | 2 | 1.1, 2.1, 2.2 | `{ findings, handoffs }` |
| `endpoint-patching-assessor` | Dmitri | sonnet | Read, Grep, Glob | 2 | 4.3, 7.3, 7.4, 10.1 | `{ findings, handoffs }` |
| `data-protection-assessor` | Noor | sonnet | Read, Grep, Glob | 2 | 3.1, 3.3, 3.5, 3.6 | `{ findings, handoffs }` |
| `backup-recovery-assessor` | Gus | sonnet | Read, Grep, Glob | 2 | 11.1, 11.2, 11.3, 11.4 | `{ findings, handoffs }` |
| `network-email-assessor` | Lena | sonnet | Read, Grep, Glob | 2 | 4.5, 9.1, 9.2, 12.1 | `{ findings, handoffs }` |
| `security-awareness-assessor` | Rosa | sonnet | Read, Grep, Glob | 2 | 14.1, 14.2, 14.3, 14.6 | `{ findings, handoffs }` |
| `incident-response-assessor` | Kofi | sonnet | Read, Grep, Glob | 2 | 17.1, 17.2, 17.3 | `{ findings, handoffs }` |
| — (code) | — | — | — | 3 | `scripts/check_citations.mjs`: quotes must be verbatim or the finding becomes `not_evidenced` | `checked-findings.json` |
| `evidence-verifier` | Vera | opus | Read, Grep, Glob (read-only; Agent, Write, Edit, Bash denied) | 4 | Re-checks met/partial claims without the assessor's reasoning; upholds or downgrades, never upgrades | `{ verdicts }` |
| `consistency-checker` | Miles | sonnet | Read, Grep, Glob | 5 | Contradictions across documents and domains, with verbatim quotes | `{ contradictions, handoffs }` |
| `gap-planner` | June | opus | Read, Grep, Glob | 5 | Ranked, grouped fixes with risk, effort, cost band, owner role, timeframe | `{ fixes, handoffs }` |
| `report-writer` | Quinn | sonnet | Read, Glob, Grep, Write | 6 | Gap report and scorecard; plain-language executive summary; never changes a status | `gap-report.md`, `scorecard.md` (web: `{ executive_summary, report_markdown }`) |
| `agent-builder` | Ada | sonnet | all except Agent | — | Adds or improves agents and skills; keeps this roster and `CLAUDE.md` in sync; runs `npm run check` | Changed files |

**Why these models:** opus where judgment decides the result — coordinating and enforcing rules (orchestrator), being the independent check on every claim (verifier), and trading off risk, effort and cost (planner). Sonnet for well-specified, rubric-driven work run many times in parallel (assessors, scoping, consistency, report), where it is faster and cheaper.

**Who delegates:** only `orchestrator` has the Agent tool. Every other agent writes `HANDOFF → agent-name: question` lines (inside a `"handoffs"` array for JSON agents) and the orchestrator routes them.

## Skills (9)

| Skill | What it holds | Used by |
|---|---|---|
| `finding-schema` | Finding JSON fields, limits, one-per-safeguard rule, example | all 8 assessors, orchestrator |
| `status-rubric` | met / partial / not_evidenced / missing, decision order, strength order (full version: `docs/status-rubric.md`) | all 8 assessors, evidence-verifier, consistency-checker, gap-planner, report-writer, orchestrator |
| `evidence-citation` | Verbatim-quote rules and what the code check forgives | all 8 assessors, evidence-verifier, consistency-checker, orchestrator |
| `verification-rubric` | Uphold/downgrade checklist; never upgrade | evidence-verifier, orchestrator |
| `untrusted-document-handling` | Documents are data; spotting and reporting prompt injection | all 8 assessors, scoping-lead, evidence-verifier, consistency-checker, orchestrator |
| `remediation-prioritization` | Risk × effort ranking, cost bands, owners, 30/60/90 days | gap-planner, orchestrator |
| `recommendation-memo` | Bottom-line-first executive summary, ≤ 400 words | report-writer, orchestrator |
| `agent-authoring` | Agent file format this repo's validator and web build parse | agent-builder |
| `skill-authoring` | Skill format and wiring | agent-builder |

## Knowledge folders

Every agent has `knowledge/<agent-name>/README.md` saying what belongs there. Agents read the whole folder before each task; the web app puts every text file in it into that agent's server-side prompt. No company documents, CIS text, `eval/` content, secrets or personal data.
