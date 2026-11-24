---
name: skill-authoring
description: "Create or improve AuditSwarm skills in .claude/skills/ and wire them to the agents that use them. Use when adding a capability or fixing a skill that gives poor results."
---

# Skill authoring

Official reference: https://code.claude.com/docs/en/skills

## File format

`.claude/skills/<skill-name>/SKILL.md`: YAML frontmatter, then instructions in Markdown.

| Field | Rule |
|---|---|
| `name` | Same as the directory name (kebab-case). |
| `description` | Key use case first, then "Use when…". ≤ 1,536 characters. No angle brackets. |
| `disable-model-invocation` | **Never set** on team skills: it blocks preloading into agents. |

## Writing rules

- Concise: a preloaded skill is injected in full into every agent that lists it, in Claude Code and in the web app's server-side prompts. Every line costs tokens on every call. Keep `SKILL.md` well under 500 lines.
- Instructions, checklists, formats and exact strings — not essays.
- Most important rules first.
- Never reproduce CIS Controls text; use the project's own summaries from `framework/cis-ig1-scope.json`.
- Never mention `eval/` content or its file name.

## Wiring

1. Add the skill to the `skills:` list of each agent that needs it.
2. Update the skill table in `docs/agent-roster.md` with its "used by" list.
3. Run `npm run check` (or `python3 scripts/validate_team.py`). An unused skill is an error.

## Improving a skill

Take a real output that went wrong → find the missing or unclear rule → make the smallest change that fixes it → re-run the agent on the same documents and compare.
