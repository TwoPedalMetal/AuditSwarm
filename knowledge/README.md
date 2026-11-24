# Knowledge folders

One folder per agent: `knowledge/<agent-name>/`. Each agent reads its whole folder before every task (Claude Code), and the web app adds every text file in the folder to that agent's server-side prompt (never sent to the browser).

- Put short, durable notes in your own words: scoring lessons, corrections from human review, preferences.
- Never put company policy documents, CIS Controls text, anything from `eval/`, secrets or personal data here. This folder is pushed to GitHub.
- Keep files short: they cost tokens on every call for that agent.
- Each folder's `README.md` says what belongs there. `npm run check` validates that every agent has one.
