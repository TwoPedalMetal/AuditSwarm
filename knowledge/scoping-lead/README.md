# Knowledge folder — Theo, Scoping Lead

`scoping-lead` reads **every file in this folder before mapping documents**. In the web app, every text file here (this README included) is added to this agent's server-side prompt; it is never sent to the browser.

## What belongs here

- Typical small-office document types and which domains they usually touch (e.g. an acceptable-use policy often covers identity, endpoint and awareness).
- Mapping mistakes from past runs that hid evidence from an assessor.

## What doesn't belong here

- A company's policy documents. Those go in the audit's documents folder (e.g. `samples/<company>/`); agents must never treat this folder as evidence.
- CIS Controls text (licence: CC BY-NC-ND). Use your own words.
- Expected results for the sample company, or anything from `eval/`.
- Passwords, API keys, client names, personal data. This folder is pushed to GitHub.

## How to add a document

1. Add a Markdown or plain-text file named `YYYY-MM-DD-short-topic.md`. Keep it short: it is sent with every call for this agent.
2. First line: where the note came from and when.
3. Run `npm run check`.
