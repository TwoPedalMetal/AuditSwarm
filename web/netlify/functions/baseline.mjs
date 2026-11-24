// POST /api/baseline  { documents }
// One Opus call does the whole audit (all 32 safeguards + contradictions) for comparison with
// the swarm. Same output schema as the swarm; the server keeps exactly one finding per control.
import { readRequest, checkDocuments, runStage, runDate } from "../lib/claude.mjs";
import { BaselineOutput } from "../lib/schemas.mjs";
import { normalizeFindings, normalizeContradictions } from "../lib/normalize.mjs";
import { CONTROL_IDS } from "../lib/team.mjs";

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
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
    normalize: (d) => ({
      findings: normalizeFindings(d.findings, CONTROL_IDS),
      contradictions: normalizeContradictions(d.contradictions, CONTROL_IDS),
    }),
  });
};

export const config = { path: "/api/baseline" };
