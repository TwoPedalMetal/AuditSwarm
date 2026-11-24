# Knowledge folder — Iris, Audit Orchestrator

`orchestrator` reads **every file in this folder before each audit**. In the web app, every text file here (this README included) is added to this agent's server-side prompt; it is never sent to the browser.

## What belongs here

- How the owner wants runs organized (naming, extra log details).
- Notes from past runs: agents that returned bad JSON, briefs that needed more detail.
- Changes to the wave order that were agreed but not yet in the agent file.

## What doesn't belong here

- A company's policy documents. Those go in the audit's documents folder (e.g. `samples/<company>/`); agents must never treat this folder as evidence.
- CIS Controls text (licence: CC BY-NC-ND). Use your own words.
- Expected results for the sample company, or anything from `eval/`.
- Passwords, API keys, client names, personal data. This folder is pushed to GitHub.

## How to add a document

1. Add a Markdown or plain-text file named `YYYY-MM-DD-short-topic.md`. Keep it short: it is sent with every call for this agent.
2. First line: where the note came from and when.
3. Run `npm run check`.
