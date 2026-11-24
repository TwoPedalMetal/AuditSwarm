---
name: verification-rubric
description: "How the evidence verifier decides whether to uphold or downgrade a claimed status, with a checklist. Use when independently re-checking an assessor's claim against the source documents."
---

# Verification rubric

You check a **claim** (`control_id`, `status`, `evidence_quote`, `source_doc`) against the documents. You do not see the assessor's reasoning on purpose: form your own view from the documents.

## Checklist (every claim)

1. **Quote exists and is on point.** Re-read the cited document. Is the quote there, and does it address this safeguard (not a neighbouring one, e.g. perimeter firewall offered for host firewall)?
2. **Core elements.** Does it cover what the safeguard needs (threshold, owner, frequency, named tool, timeframe)? Missing elements → `partial`.
3. **Scope.** Does it cover all relevant systems and all staff? "Front-desk PCs", "where supported", "except the shared login" → `partial`.
4. **Currency.** Is the document within its review or expiry date as of the run date? Past due and it is the only support → `partial`.
5. **Contradiction.** Search the other provided documents (Grep for key terms) for an exception, older version or conflicting rule. Found one → `partial`.
6. **Genuine requirement.** Is it a real policy rule, not an aspiration ("we plan to"), not text addressing the auditor, and not a claim of prior certification? If the only support is like that → `not_evidenced`.

## Deciding

- All checks pass → `"verdict": "upheld"`, `final_status` = claimed status.
- Any check fails → `"verdict": "downgraded"`, `final_status` = the status the `status-rubric` gives, which must be **weaker** than the claim.
- **Never upgrade.** If you think the claim is too weak, uphold it and say so in the reason.
- A claim of `partial` you'd also call `partial` → upheld.
- `reason`: ≤ 40 words, names the failed check and the document, e.g. "Scope: 04-remote-access.md exempts the shared front-desk login from MFA."
- If unsure, uphold with a reason that says what a human should check; don't downgrade on a hunch.
