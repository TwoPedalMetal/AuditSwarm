---
name: finding-schema
description: "The Finding JSON schema assessors return: field rules, limits and one example. Use whenever you produce or check findings for a domain."
---

# Finding schema

Return **JSON only**: no prose, no Markdown fences, no signature. Exactly **one finding per safeguard** in your domain — no extras, none skipped, no duplicates.

```json
{
  "findings": [Finding, ...],
  "handoffs": ["HANDOFF → agent-name: question"]
}
```

`handoffs` is optional; omit it or use `[]` when you have none. Never put HANDOFF lines anywhere else.

## Finding fields

| Field | Type | Rule |
|---|---|---|
| `control_id` | string | The safeguard ID exactly as listed in your agent file, e.g. `"5.2"`. |
| `status` | string | One of `met`, `partial`, `not_evidenced`, `missing` (see `status-rubric`). |
| `evidence_quote` | string | Exact verbatim substring of ONE document, ≤ 40 words (see `evidence-citation`). `""` when status is `missing`. |
| `source_doc` | string | Exact file name of the quoted document, e.g. `"03-access-control.md"`. `""` when status is `missing`. |
| `rationale` | string | ≤ 40 words. Why this status: which core element is present or absent, scope, currency, contradiction. |
| `remediation` | string | ≤ 30 words. The concrete next step to reach `met`. For `met`, `""` or a short "keep doing" note. |
| `confidence` | string | `high`, `medium` or `low`. |

## Rules

- Field names and status strings are exact and lower-case. No extra fields.
- One quote per finding. Pick the single sentence that best supports the status; mention other documents in `rationale`.
- `not_evidenced` findings should still quote the vague sentence they are based on, so a reviewer can see it.
- Word limits are hard limits; count them.

## Example (generic, not from any real company)

```json
{
  "findings": [
    {
      "control_id": "5.3",
      "status": "partial",
      "evidence_quote": "The office manager reviews user accounts every quarter and disables any that are no longer needed.",
      "source_doc": "02-account-management.md",
      "rationale": "Quarterly review and an owner are stated, but no inactivity threshold is defined, so idle accounts may stay active up to three months.",
      "remediation": "Add a 45-day inactivity rule: accounts unused for 45 days are disabled by the IT provider and confirmed at the quarterly review.",
      "confidence": "high"
    }
  ],
  "handoffs": []
}
```
