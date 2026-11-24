# Knowledge folder — Dmitri, Endpoint & Patching Assessor

`endpoint-patching-assessor` reads **every file in this folder before each assessment**. In the web app, every text file here (this README included) is added to this agent's server-side prompt; it is never sent to the browser.

## What belongs here

- Short domain notes in your own words: how to read typical small-office policies for endpoint & patching, wording that has fooled the assessor before, and how you want borderline cases scored.
- Corrections from reviewed audits ("we scored X as met but a human reviewer said partial because…").

## What doesn't belong here

- Evidence for a specific company. Policy documents go in the audit's documents folder (e.g. `samples/<company>/`), never here — the assessor must never quote this folder.
- CIS Controls text (licence: CC BY-NC-ND). Use your own words.
- Expected results for the sample company, or anything from `eval/`.
- Passwords, API keys, client names, personal data. This folder is pushed to GitHub.

## How to add a document

1. Add a Markdown or plain-text file named `YYYY-MM-DD-short-topic.md`. Keep it short: it is sent with every call for this agent.
2. First line: where the note came from and when.
3. Run `npm run check`.

## Domain notes

- Read every document's review date before scoring; a stale document caps a safeguard at `partial`.
- Look for the most specific sentence on each topic; exceptions elsewhere beat blanket claims.
