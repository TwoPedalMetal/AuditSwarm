# Deliverables

Audit runs write here, one folder per company and run date:

```
deliverables/<company>/<YYYY-MM-DD>/
  scope.json              wave 1: document → domains/safeguards map (scoping-lead)
  findings/<domain>.json  wave 2: one file per domain assessor, { findings, handoffs }
  checked-findings.json   wave 3: after the code citation check (scripts/check_citations.mjs)
  verdicts/<domain>.json  wave 4: evidence-verifier verdicts
  contradictions.json     wave 5: consistency-checker
  fixes.json              wave 5: gap-planner
  final-findings.json     final statuses with a per-control trail of every change
  scorecard.md            wave 6: status table by domain
  gap-report.md           wave 6: executive summary, fixes, contradictions, findings
  run-log.md              waves, agents, parallelism, downgrade and rejection counts
```

A second run on the same day gets a `-2` suffix.

Everything here is a **draft for human review, not an attestation**. Runs on the sample company (`samples/coquina-bay-dental/`) are about a fictional business and are fine to commit as examples.

**Real client runs:** the findings quote the client's own policies. Don't commit them to this repository (it is pushed to GitHub) unless you have decided to; keep them out of git or in a private location.
