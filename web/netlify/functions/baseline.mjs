// POST /api/baseline  { documents }
// One Opus call does the whole audit (all 32 safeguards + contradictions) for comparison with
// the swarm. Same output schema as the swarm; the server keeps exactly one finding per control.
// The browser runs it through the background job (baseline-job-background.mjs), because one
// call writing 32 findings doesn't fit the ~30 s limit of a normal function. This synchronous
// route stays for small inputs and tests.
import { readRequest, checkDocuments, runStage, runDate } from "../lib/claude.mjs";
import { BaselineOutput } from "../lib/schemas.mjs";
import { normalizeFindings, normalizeContradictions } from "../lib/normalize.mjs";
import { CONTROL_IDS } from "../lib/team.mjs";

// body has already passed readRequest (password, size). Returns the NDJSON Response.
export function baselineResponse(body, { deadlineMs } = {}) {
  const docs = checkDocuments(body.documents);
  if (docs.error) return docs.error;

  const task = `## Single-pass audit

Run date: ${runDate()}. Judge each document's currency against this date.

Audit the documents above against all ${CONTROL_IDS.length} safeguards (${CONTROL_IDS.join(", ")}). Return exactly one finding per safeguard, in this order, then every cross-document contradiction. Quote only from the documents above, using their exact file names.`;

  return runStage({
    stage: "baseline",
    agent: "baseline",
    schema: BaselineOutput,
    task,
    documents: docs.documents,
    deadlineMs,
    normalize: (d) => ({
      findings: normalizeFindings(d.findings, CONTROL_IDS),
      contradictions: normalizeContradictions(d.contradictions, CONTROL_IDS),
    }),
  });
}

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
  return baselineResponse(body);
};

export const config = { path: "/api/baseline" };
