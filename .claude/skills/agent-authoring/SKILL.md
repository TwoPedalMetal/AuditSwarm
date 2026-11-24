---
name: agent-authoring
description: "Create or improve AuditSwarm subagents in .claude/agents/ in the exact format the validator and the web app's build-team script parse. Use when adding an agent or fixing one that gives poor results."
---

# Agent authoring

Official reference: https://code.claude.com/docs/en/sub-agents

## File format (parsed by `scripts/validate_team.py` and `web/scripts/build-team.mjs`)

`.claude/agents/<name>.md`. The opening `---` must be the first line.

```
---
name: <kebab-name, equals the file name>
description: "<when to use; one or two sentences>"
model: opus|sonnet
color: red|blue|green|yellow|purple|orange|pink|cyan
tools: Read, Grep, Glob          # allowlist, OR omit and use disallowedTools
disallowedTools: Agent           # every agent except the orchestrator
skills:
  - <skill-name>
---

# <Title>

<one-paragraph role statement>

## Who you are

Your name is **<FirstName>**.

- **Voice:** <one line>
- **Working style:** <one line>
```

Then: `## Inputs`, `## Process` (step 1 always: read `knowledge/<name>/` first), `## Output` (the exact JSON shape), `## Guardrails`.

## Rules

| Item | Rule |
|---|---|
| `model` | `opus` for judgment-heavy roles (orchestrator, verifier, planner); `sonnet` for the rest. Must match the expected model in the validator. |
| Tools | Only the orchestrator may have `Agent`. Read-only roles: `tools: Read, Grep, Glob`. Never give a reviewer Write/Edit/Bash. |
| Output | JSON agents return JSON only — no prose, no signature. Hand-offs go in a `"handoffs"` array as `HANDOFF → agent-name: question`. |
| Documents | Always list `untrusted-document-handling` for agents that read policy documents. |
| Answer key | Never reference `eval/` content or its file name in agent, skill or knowledge files; the validator fails if you do. |
| Assessors | Name `<domain-id>-assessor` exactly as `framework/cis-ig1-scope.json` `domains[].agent`; the body lists every safeguard ID in that domain. |
| Description | Short; all agent descriptions share one token budget. |

## After creating or changing an agent

1. Create `knowledge/<name>/README.md` (copy an existing one's layout).
2. Update `docs/agent-roster.md` (agent row and skill wiring) and the team table in `CLAUDE.md`.
3. If it changes model or name, update `EXPECTED` in `scripts/validate_team.py`.
4. Run `npm run check` (or `python3 scripts/validate_team.py`) and fix every error.
