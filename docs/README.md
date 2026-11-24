# AuditSwarm research pack

_November 2026. Phase 1 background research for AuditSwarm, which audits a small business's
written security policies against CIS Controls v8.1 IG1 and drafts a gap report for human
review._

## Files

- [cis-controls-ig1.md](cis-controls-ig1.md) — what CIS Controls v8.1 and IG1 are, their structure, what changed in v8.1, and the license check (why we store IDs and our own summaries only).
- [scope.md](scope.md) — the 32 in-scope safeguards by domain, why these, and what is out of scope for v1.
- [status-rubric.md](status-rubric.md) — the four statuses, decision order, downgrade-only strength order, and worked examples.
- [how-a-policy-audit-works.md](how-a-policy-audit-works.md) — design review vs. operating effectiveness, evidence and sufficiency, reviewer independence, why the output is a draft.
- [small-business-security-gaps.md](small-business-security-gaps.md) — common SMB gaps with data, mapped to safeguards, plus a HIPAA note for dental and healthcare practices.
- [questionnaires-and-cyber-insurance.md](questionnaires-and-cyber-insurance.md) — what vendor questionnaires and insurance applications ask, mapped to safeguard IDs.
- [decision-log.md](decision-log.md) — design decisions D-001 to D-016 and the reasons for them.
- [sources.md](sources.md) — numbered sources `[n]` cited across the pack.

## How agents use this pack

- **Domain assessors** use [status-rubric.md](status-rubric.md) and [scope.md](scope.md)
  (with `framework/cis-ig1-scope.json`, the machine-readable source of truth) to rate each
  safeguard from quoted policy text.
- **The evidence-verifier** uses [how-a-policy-audit-works.md](how-a-policy-audit-works.md)
  (plus the rubric) to re-judge claims independently, without seeing the assessor's
  reasoning, and may only uphold or downgrade.
- **The gap-planner** uses [small-business-security-gaps.md](small-business-security-gaps.md)
  and [questionnaires-and-cyber-insurance.md](questionnaires-and-cyber-insurance.md) to rank
  fixes by risk and by how likely they are to come up with insurers and customers.

## Ground rules

- No CIS safeguard text is reproduced anywhere (CC BY-NC-ND 4.0; see D-002).
- Every factual claim is cited `[n]`. Anything we could not confirm is marked "not verified".
- Statuses describe written policy, not proof that controls operate. Reports are drafts for
  human review, not attestations.
