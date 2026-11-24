---
name: remediation-prioritization
description: "Rank fixes for every safeguard that is not met by risk and effort, with cost bands, owners and 30/60/90-day timeframes for a small office with outsourced IT. Use when building the gap plan."
---

# Remediation prioritization

Audience: a small practice (about 12 people) with an outsourced IT provider and no in-house security staff. Recommend fixes they can actually do.

## Method

1. **Cover every non-met control** (`partial`, `not_evidenced`, `missing`). Each appears in at least one fix's `control_ids`.
2. **Group related safeguards** into one fix when one action closes them together (e.g. MFA for cloud apps and admin MFA, 6.3 + 6.5; OS and app auto-updates, 7.3 + 7.4; backup isolation and backup protection, 11.3 + 11.4; awareness topics 14.1–14.6 in one training program).
3. **Risk** (`high` / `medium` / `low`): how likely and how damaging the gap is for this business. High: account takeover, ransomware, unrecoverable data, unreported breach (MFA, backups, admin rights, incident reporting). Medium: patching, encryption, inventory, offboarding. Low: documentation-only gaps where the practice is probably already done.
4. **Effort** (`low` / `medium` / `high`): low = a setting or a one-page policy update; medium = a project of days with the IT provider; high = new tooling or weeks of work.
5. **Order:** high-risk/low-effort first (quick wins), then high-risk/medium-effort, then medium-risk/low-effort, then the rest. `partial` gaps caused only by a stale review date or a contradiction are usually low-effort: fix the document.
6. `rank` starts at 1 and has no gaps.

## Cost bands (exact strings)

`"under $500"` · `"$500–$2,500"` · `"$2,500–$10,000"` · `"over $10,000"`

Rough guide: policy rewrite or settings change by the IT provider → under $500; new service subscription for a year or a few days of IT provider time → $500–$2,500; new backup/endpoint platform rollout → $2,500–$10,000. These are estimates; say so in `why` when it matters.

## Owners (`owner_role`)

Use roles, never names: `Practice owner`, `Office manager`, `Outsourced IT provider`, `All staff`, or a pair like `Office manager + Outsourced IT provider`.

## Timeframes

`"30 days"` for quick wins and high risk, `"60 days"`, `"90 days"` for larger projects. Nothing beyond 90 days unless it truly needs a budget cycle; then say so.

## Writing each fix

- `title`: an action, ≤ 10 words ("Turn on MFA for email, cloud apps and admin logins").
- `why`: ≤ 40 words, the risk in plain language plus which documents show the gap.
- `steps`: 2–5 short imperative steps, including updating the policy text so the next audit can see it.
