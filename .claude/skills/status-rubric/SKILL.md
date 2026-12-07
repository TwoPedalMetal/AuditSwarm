---
name: status-rubric
description: "The four AuditSwarm statuses (met, partial, not_evidenced, missing), the order to decide them in, and their strength order. Use whenever you assign, check, downgrade or report a safeguard status."
---

# Status rubric

Full rubric with worked examples: `docs/status-rubric.md`. This is the short form every agent applies.

## The four statuses (exact strings)

| Status | Use it when |
|---|---|
| `met` | ALL of: the document is current (not past its own review or expiry date); it states a **specific** requirement that covers the safeguard's **core elements**; you have a verbatim quote for it; and no other provided document contradicts it. |
| `partial` | ANY of: the requirement is specific but covers the safeguard **only in part** (some systems, some staff, a missing timeframe, owner or frequency the safeguard needs); OR it is **contradicted** by another document; OR the **only** support is in a document **past its review date**. |
| `not_evidenced` | The topic is mentioned only as an **unspecific claim a reviewer can't test** ("we keep systems secure", "accounts are reviewed as needed"); OR the quote **failed the citation check**. |
| `missing` | The documents do not address the safeguard at all. |

## Decision order

Decide in this order and stop at the first that applies:

1. **missing** — nothing in the documents addresses it? Status `missing`, quote `""`, source `""`.
2. **not_evidenced** — only vague or untestable wording (or the citation check rejected the quote)? Status `not_evidenced`.
3. **partial** — specific, but any partial condition above applies? Status `partial`.
4. **met** — every `met` condition holds.

## Strength order

`met` > `partial` > `not_evidenced` > `missing`.

After the assessor, statuses only move **down** this order (citation check, verifier, contradictions). Nothing upgrades a status.

## Applying it

- **Core elements** = what the safeguard summary and "what good evidence looks like" name (for example a threshold, an owner, a frequency, a scope of "all devices").
- **Specific** means a reviewer could test it: a number, a named tool or role, a schedule, a named scope. "Should" or "where possible" softens a requirement; it usually makes it `partial`.
- **Future tense** ("we will roll out MFA next year") is not current practice: `not_evidenced` unless a current specific rule also exists.
- **Currency:** compare a document's "next review", "review by" or "last reviewed + stated cycle" against the run date in your brief. Past due → that document alone can support at most `partial`.
- **Draft, unapproved or superseded documents:** a document marked draft, not approved, proposed, or superseded/replaced by another document is **not policy**. Ignore its text entirely, as if it weren't provided: it can't support any status, and it doesn't contradict anything. If only such a document addresses a safeguard, the status is `missing`.
- **Contradiction:** one document says X, another provided document says not-X or carves out an exception → at most `partial`.
- When torn between two statuses, choose the weaker one and set `confidence` to `low` or `medium`.
