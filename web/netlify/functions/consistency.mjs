// POST /api/consistency  { documents, findings: Claim[] }
// The consistency checker looks for contradictions across documents.
import { readRequest, checkDocuments, runStage, runDate, json } from "../lib/claude.mjs";
import { ConsistencyOutput } from "../lib/schemas.mjs";
import { cleanClaims, normalizeContradictions } from "../lib/normalize.mjs";
import { CONTROL_IDS } from "../lib/team.mjs";

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
  const docs = checkDocuments(body.documents);
  if (docs.error) return docs.error;
  const c = cleanClaims(body.findings ?? [], CONTROL_IDS);
  if (c.error) return json(400, { error: c.error.replace("claims", "findings") });

  const extra = `<current_findings>\n${JSON.stringify(c.claims, null, 1)}\n</current_findings>`;
  const task = `## Web app: consistency step

Run date: ${runDate()}.

Find every contradiction across the documents above: one document states a rule and another states an exception, an older version or the opposite. The current findings are listed for context only; check the documents themselves. Quote both sides verbatim with exact file names, list the affected safeguard IDs, and rate severity. Return [] if there are none.`;

  return runStage({
    stage: "consistency",
    agent: "consistency-checker",
    schema: ConsistencyOutput,
    task,
    documents: docs.documents,
    extra,
    normalize: (d) => ({ contradictions: normalizeContradictions(d.contradictions, CONTROL_IDS) }),
  });
};

export const config = { path: "/api/consistency" };
