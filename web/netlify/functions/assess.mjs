// POST /api/assess  { domain, documents }
// One domain assessor returns one finding per safeguard in its domain. The server keeps exactly
// one finding per control: unknown IDs dropped, duplicates dropped, absent ones filled as missing.
import { readRequest, checkDocuments, runStage, runDate, json } from "../lib/claude.mjs";
import { AssessOutput } from "../lib/schemas.mjs";
import { normalizeFindings } from "../lib/normalize.mjs";
import { DOMAINS, controlsIn, assessorFor } from "../lib/team.mjs";

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
  const agent = typeof body.domain === "string" ? assessorFor(body.domain) : undefined;
  if (!agent) return json(400, { error: `domain must be one of: ${DOMAINS.map((d) => d.id).join(", ")}.` });
  const docs = checkDocuments(body.documents);
  if (docs.error) return docs.error;
  const ids = controlsIn(body.domain);

  const task = `## Web app: assessment step

Run date: ${runDate()}. Judge each document's currency against this date.

Assess the ${body.domain} safeguards ${ids.join(", ")} against the documents above. Return exactly one finding for each of these ${ids.length} IDs, in this order, and no others. Quote only from the documents above, using their exact file names (${docs.documents.map((d) => d.name).join(", ")}).`;

  return runStage({
    stage: "assess",
    agent,
    schema: AssessOutput,
    task,
    documents: docs.documents,
    normalize: (d) => ({ findings: normalizeFindings(d.findings, ids), handoffs: d.handoffs || [] }),
  });
};

export const config = { path: "/api/assess" };
