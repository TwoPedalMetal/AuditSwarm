# AuditSwarm

AuditSwarm checks a small business's written security policies against **32 CIS Controls v8.1
Implementation Group 1 (IG1) safeguards**. A team of AI agents assesses each domain in parallel. A
code check confirms every evidence quote really appears in the cited document, and an independent
verifier agent re-checks every positive claim. The output is a scorecard and a ranked gap report.
A **single-call baseline** (one strong Opus chat with the same inputs) runs on the same documents, so
you can measure whether the swarm beats it.

> Every report is a **draft for human review – not an attestation**. The sample companies are
> **fictional**.

Built for a graduate course on business innovation with AI. Patterns follow the
[Experts21](https://github.com/fenago/Experts21) reference build.

## What's in the repo

| Path | What it is |
|---|---|
| `docs/` | Research pack: CIS IG1 and its license, how a policy audit works, small-business gaps, questionnaires and cyber insurance, the status rubric, scope, sources, decision log. Start at `docs/README.md` |
| `framework/cis-ig1-scope.json` | The 32 in-scope safeguards: IDs plus our own one-line summaries (CIS text is CC BY-NC-ND 4.0, so it is not copied) |
| `.claude/agents/`, `.claude/skills/` | The 15-agent team and 9 shared skills, used by Claude Code and (at build time) by the web app |
| `knowledge/<agent>/` | Each agent's own documents |
| `samples/` | Five fictional companies: Coquina Bay Dental (8 short policies with planted flaws), an injection-test copy of it, and three harder ones built to separate the swarm from one strong call: Lantern Ledger CPA (long documents, buried evidence, superseded bait), Brightwave Creative (informal, many gaps, tests over-crediting) and Saltmarsh Property Group (12 documents near the size cap, draft and superseded versions, cross-office contradictions) |
| `eval/answer-key.json` | Correct status for every safeguard plus the planted flaws. Never in a prompt or the browser |
| `web/` | React + Vite app; every Claude call runs in a Netlify Function (`web/netlify/functions/`). Contract: `web/API.md` |
| `scripts/` | `validate_team.py` (team checks), `check_citations.mjs` (citation check for Claude Code runs) |
| `test/` | Node built-in test runner; no API key needed |
| `deliverables/` | Reports written by Claude Code runs |

## Architecture

```mermaid
flowchart LR
  U[Browser<br/>React app] -->|1 call| S[scoping-lead<br/>Theo · Sonnet]
  S --> A1[8 domain assessors<br/>Sonnet, in parallel]
  A1 --> C{{Citation check<br/>code only}}
  C -->|met / partial claims<br/>no rationale| V[evidence-verifier<br/>Vera · Opus<br/>1 call per domain]
  V --> K[consistency-checker<br/>Miles · Sonnet]
  V --> P[gap-planner<br/>June · Opus]
  K --> X{{Apply contradictions<br/>code only}}
  P --> R[report-writer<br/>Quinn · Sonnet]
  X --> R
  R --> O[Scorecard + gap report<br/>Markdown / HTML export]
  U -.same docs, rubric, schema.-> B[Baseline<br/>one Opus call]
  O --> SC[/api/score<br/>answer key, server-side/]
  B --> SC
  subgraph Netlify Functions
    S
    A1
    V
    K
    P
    R
    B
    SC
  end
```

The browser drives the waves (at most 4 calls in flight, retry with backoff on 429/529). Each
Netlify Function makes exactly one Claude call and streams the result back, so every call fits
the ~30-second limit Netlify enforced in practice (its docs say 60; see D-017). The API key lives only in the functions.

Statuses (`docs/status-rubric.md`): **met**, **partial**, **missing**, **not_evidenced**. Statuses
only get weaker after the assessor: a failed citation becomes `not_evidenced`, the verifier can
only uphold or downgrade, and a `met` control whose own evidence is contradicted by another passage becomes `partial`. Code
builds the scorecard from final statuses, so the report writer can't change one.

## Why multiple agents

- **Context isolation.** Each assessor sees only its domain's safeguards and the documents scoped
  to it, so attention isn't spread across 32 controls at once.
- **Parallel coverage.** Eight assessors run at the same time; every safeguard gets its own finding
  (the server fills any gap as `missing` rather than letting one go silently unanswered).
- **Independent verification.** The verifier gets the claim and the source documents but **not**
  the assessor's reasoning, so it can't be argued into agreeing. This mirrors auditor
  independence (`docs/how-a-policy-audit-works.md`).
- **Code-level citation checks.** Every quote must appear verbatim in the cited document after
  whitespace/case normalization. A model can't talk its way past this check; rejected citations
  are counted on every run.
- **Model mix.** Sonnet for high-volume reading (scoping, assessors, consistency, report); Opus
  where judgment matters (verification, prioritization, the orchestrator and the baseline).

Whether this beats one strong chat is an empirical question. The **Compare** page answers it per
run: status agreement with the answer key, planted flaws caught, citations that would fail,
cost, and time.

## Saved runs and example runs

Every finished run on a sample company is saved automatically under a retrieval code
(`XXXX-XXXX-XXXX`). Reopening one shows its scorecard, gap report, comparison and exports again
with **no new API calls**. This follows the pattern from simple-suno.
- **Your saved runs** (Input screen) lists the runs this browser saved. Any code can be opened
  from any device, or shared as a link: `https://<site>/?run=XXXX-XXXX-XXXX`.
- **Example runs:** with the password, tick "Show as an example run for reviewers" on a run. It
  is then listed on the landing page, where anyone can open it without the password. Viewing
  costs nothing.
- **Runs on uploaded policies** are saved only if you tick "Save this run's results". Saved runs
  are stored unencrypted in Netlify Blobs and readable by anyone with the code, so don't use
  this for real company policies. Document text itself is never stored, only results and short
  evidence quotes (decision D-018).

## Run it in Claude Code

```bash
claude
```

Then ask:

```
@agent-orchestrator Audit the sample company in samples/coquina-bay-dental/
```

Iris (the orchestrator) runs the waves with the Agent tool and writes the run to
`deliverables/coquina-bay-dental/<date>/`: findings per domain, `checked-findings.json` from the
citation script, verdicts, `scorecard.md`, and `gap-report.md`. `.claude/settings.json` blocks
agents from reading `eval/`. To grow or fix the team, ask `@agent-agent-builder`. See the
"AuditSwarm agent team" section of `CLAUDE.md`.

## Run the checks (no API key needed)

```bash
npm --prefix web ci
```

```bash
npm run check
```

`npm run check` validates the team (agents, skills, models, wiring, framework, answer key), builds
the web app, and runs every test. The tests cover:
- The citation check rejects a fabricated quote and accepts a real one.
- The answer key and agent prompts are not in the built browser files.
- The functions fail closed without `APP_PASSWORD` and check the password.
- Size limits, assessor output normalization, the verifier's downgrade-only rule, and scoring.
- The pipeline and retry pool.

`node web/scripts/e2e-mock.mjs` (after a build) drives the whole UI in Playwright with mocked
API routes and the production CSP.

## Deploy on Netlify

1. Netlify → **Add new project → Import from Git** → pick this repo, branch `main`. Leave the build
   settings empty; `netlify.toml` sets base `web`, `npm run build`, publish `dist`, and the
   functions folder.
2. **Project configuration → Environment variables**, both marked **secret**:
   - `ANTHROPIC_API_KEY`: your Claude API key.
   - `APP_PASSWORD`: a long shared password. The functions refuse to run without it.
3. **Deploys → Trigger deploy** (or **Retry deploy**). Environment variables only apply to deploys
   started after they are set.
4. Optional overrides:
   - Models: `MODEL_OPUS` / `MODEL_SONNET` (default `claude-opus-5-5` / `claude-sonnet-5-5`).
   - Effort: `EFFORT_OPUS` (default `medium`), `EFFORT_SONNET` (`low`), `EFFORT_PLAN` (`low`),
     `EFFORT_BASELINE` (defaults to `EFFORT_OPUS`).
   - Baseline speed: `BASELINE_SPEED` (`standard` by default; `fast` bills 2× and has its own,
     smaller rate limit).
   - `DISABLE_FALLBACKS=1` turns off server-side refusal fallbacks.
5. Disable the Netlify Drawer (Project configuration → Developer settings → Collaboration tools),
   because the strict CSP blocks it. Decide whether to make the project public.

Every merge to `main` is a production deploy. Test on Deploy Previews from pull requests.

## Cost per run (estimate)

Measured prompt sizes: shared block ~4.4k tokens, each agent ~1.2–2.2k, the Coquina Bay documents
~5.7k. At list prices (Opus 5.5 $4/$20, Sonnet 5.5 $2/$10 per million input/output tokens):

| Run | Calls | Rough cost |
|---|---|---|
| Swarm on the sample company | ~19 (1 scope, 8 assess, ≤8 verify, consistency, plan, report) | about $1.00–1.50, most of it the 8 Opus verifier calls |
| Baseline (one Opus call, background job) | 1 | about $0.20–0.30 at standard speed |

Prompt caching lowers repeat costs. Every run shows its actual tokens per stage and estimated
cost in the run summary. Prices are in `web/shared/pricing.mjs`; check
the [pricing page](https://platform.claude.com/docs/en/about-claude/pricing).

## Security notes

- The API key is used only in Netlify Functions. `APP_PASSWORD` is required, compared in constant
  time, and the app fails closed when it is unset.
- Policy text is sent to the Claude API for the run only. Functions don't store or log it; errors
  log only the failure class.
- Policy documents are treated as untrusted data. They are wrapped in tags that a document can't
  close, and every agent has the `untrusted-document-handling` skill. `samples/injection-test/`
  tests this.
- The CSP allows only same-origin scripts, styles, and connections. Model output is rendered as text
  (no raw HTML), and exports escape everything.
- The answer key is copied only into the server-side scoring function. A test fails the build if
  it leaks into the browser bundle.

## Known limits (v1)

- **Policy review only.** It checks what the documents say, not whether controls operate (no
  logs, screenshots, or interviews). Results are a draft for a human reviewer.
- **The function time limit shapes the design.** Netlify documents 60 s, but a diagnostic
  function on this account was cut off at 29 s, so every call is sized for ~30 s with a 25 s
  deadline (`FUNCTION_DEADLINE_MS`). The single-call baseline can't fit that, so it runs as a
  Netlify **background function** (up to 15 minutes): the browser starts the job and polls
  `/api/baseline-status`. That lets it use the same Opus effort as the swarm at standard speed,
  and it waits out rate limits (429) on the server instead of failing. Input is capped at 12
  documents, 40k characters each, 150k in total.
- **The verifier only downgrades.** A control an assessor wrongly marks `missing` is not
  re-checked.
- **The gap planner runs in parallel with the consistency checker**, so it plans from
  post-verification statuses. The report writer adds fixes for controls that contradictions
  downgraded.
- **Scoring needs an answer key**, so it exists only for the sample companies, and one fictional
  company is a small eval set.
- **Only Markdown and plain text** are accepted (no PDF or DOCX).
- **Not tested live from the build environment.** Network access was restricted, so every test
  ran against mocked API responses. Fast mode with fallbacks, real latency, and cache hit rates
  need checking on a Deploy Preview.

## Ideas for v2

- More sample companies and an eval harness that runs N times and reports variance.
- PDF/DOCX input and evidence beyond policies (screenshots, exported settings).
- A verifier pass that also challenges `missing` findings.
- Contradiction-aware replanning, or a second planner pass for downgraded controls.
- IG2 safeguards and mappings to HIPAA Security Rule and insurer questionnaires.
- Background functions for larger document sets.

## Resources

- [CIS Controls v8.1](https://www.cisecurity.org/controls/v8-1) (CC BY-NC-ND 4.0;
  [terms of use](https://cas.docs.cisecurity.org/en/latest/source/terms-of-use/))
- Claude Code [subagents](https://code.claude.com/docs/en/sub-agents) and
  [skills](https://code.claude.com/docs/en/skills)
- Claude API docs:
  - [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
  - [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
  - [models](https://platform.claude.com/docs/en/about-claude/models/overview)
- [Netlify Functions](https://docs.netlify.com/build/functions/overview/) and their
  [limits](https://docs.netlify.com/build/functions/configuration/)
- [Experts21](https://github.com/fenago/Experts21) reference build
