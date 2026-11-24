# How a policy audit works

_Research pack, November 2026. Citations `[n]` refer to [sources.md](sources.md)._
_Primary reader: the `evidence-verifier` agent._

## 1. Design review vs. operating-effectiveness testing

Assurance work separates two questions:

| Question | Name | Typical evidence | Example in the SOC 2 world |
|---|---|---|---|
| Is the control described and designed to meet the requirement? | Design (policy) review | Written policies, procedures, standards | Type 1: design at a point in time [28] |
| Did the control actually work over a period? | Operating-effectiveness testing | Records, logs, tickets, screenshots, samples over time | Type 2: design **and** operating effectiveness over a period [28] |

**AuditSwarm does design review only.** It reads written documents and asks: "Does a current
document state a specific, testable requirement that covers this safeguard?" It cannot see
whether staff follow the policy. A `met` status means "the written policy covers it", not
"the control works". Insurers and OCR both stress that written policy alone is not proof:
underwriters ask for coverage reports and restore-test records [32][33], and HIPAA
enforcement shows that drafting policies is not enough by itself [37].

## 2. What counts as evidence

| Evidence type | What it proves | Used by AuditSwarm? |
|---|---|---|
| Written policy or procedure statement ("Backups run nightly and one copy is kept offline") | Intent and design | **Yes, only this** |
| Records: logs, tickets, training completion lists, restore-test reports | That the control ran | No (out of scope) |
| Screenshots or configuration exports (MFA policy, BitLocker status) | Configuration at a moment | No |
| Interviews and observation | Practice and awareness | No |

ISO 19011's evidence-based principle says audit evidence should be verifiable [26]. For us
"verifiable" has a narrow, mechanical meaning: every `met` or `partial` finding must carry a
**verbatim quote** and the source document name, and code checks that the quote really
appears in that document before any model verifies it (D-006).

## 3. Sufficiency and specificity

A statement is sufficient evidence for a safeguard only if a reviewer could test it later.
Check for:

- **What:** the specific action or setting (e.g. "full-disk encryption", "MFA").
- **Scope / who:** which systems, accounts or staff it covers ("all laptops", "all staff").
- **When / how often:** a frequency or deadline where the safeguard implies one
  ("annually", "within 24 hours of departure", "at least weekly").
- **Owner:** who is responsible, where the safeguard is about a process.
- **Currency:** the document is not past its own stated review date. HIPAA, for example,
  requires periodic review of security documentation [17]; a stale document is weak
  evidence.

Unspecific statements ("we follow industry best practices", "IT handles security") are not
testable and earn `not_evidenced`. Statements that are specific but incomplete earn
`partial`. See [status-rubric.md](status-rubric.md).

## 4. Status ratings

We use four statuses: `met`, `partial`, `not_evidenced`, `missing`, decided in a fixed order
and with a strength order used for "downgrade only" verification. Full definitions and
examples: [status-rubric.md](status-rubric.md).

## 5. Independence and objectivity of the reviewer

Professional audit standards separate the person who does the work from the person who
checks it:

- **IIA Global Internal Audit Standards (2024, effective January 9, 2025):** Principle 2,
  Maintain Objectivity, requires an impartial, unbiased attitude; Principle 7 and Standard
  7.1 cover organizational independence [24][25].
- **ISO 19011 principles:** integrity, fair presentation, due professional care,
  confidentiality, independence, evidence-based approach and risk-based approach [26].
  Independence is the basis for impartial audits and objective conclusions; auditors should
  be free from bias and conflicts of interest [27].
- **Attestation concepts (AICPA SOC reports):** a report on operating effectiveness rests on
  testing over time, not on management's description alone [28]. We have not read the
  AICPA standards directly (not verified at primary source).

### Why the verifier does not see the assessor's reasoning

The `evidence-verifier` gets each **claim** (control ID, proposed status, quote, source
document) and the **source documents**, but never the assessor's rationale (D-005;
`Claim` type in `web/API.md`). Reasons:

1. **Anchoring:** a persuasive rationale pulls a reviewer toward agreeing. Without it the
   verifier must judge the quote against the safeguard on its own.
2. **Error propagation:** if the rationale misreads the policy, showing it to the verifier
   spreads the misreading instead of catching it.
3. **Re-performance:** auditors check work by redoing it from the evidence, not by
   rereading the first person's conclusion. That is the evidence-based approach in
   ISO 19011 [26].

The verifier can only **uphold or downgrade** (never upgrade), and code enforces that the
final status is never stronger than the claim (D-004).

## 6. Why the output is a draft, not an attestation

Every AuditSwarm report says "Draft for human review – not an attestation". Reasons:

- It reviews design only. No records, no sampling, no operating-effectiveness testing (§1).
- The reviewers are language models. They are not independent, qualified practitioners,
  and they carry no professional accountability.
- Attestation is a regulated professional service. In the US, SOC examinations are performed
  by CPAs under AICPA standards [28] (detail not verified at primary source).
- Policy text is untrusted input that could contain manipulative instructions (D-011). A
  human must review the result before anyone relies on it.

Use the report as a gap list and a starting point for a human reviewer, an insurer
questionnaire, or a remediation plan.
