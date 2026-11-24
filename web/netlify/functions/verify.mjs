// POST /api/verify  { domain, documents, claims: Claim[] }
// The evidence verifier re-checks claims independently. It gets each claim's status, quote and
// source only (never the assessor's rationale), and the server forces every final_status to be
// no stronger than the claim, so verification can only downgrade.
import { readRequest, checkDocuments, runStage, runDate, json } from "../lib/claude.mjs";
import { VerifyOutput } from "../lib/schemas.mjs";
import { cleanClaims, normalizeVerdicts } from "../lib/normalize.mjs";
import { DOMAINS, controlsIn } from "../lib/team.mjs";

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
  const ids = typeof body.domain === "string" ? controlsIn(body.domain) : [];
  if (!ids.length) return json(400, { error: `domain must be one of: ${DOMAINS.map((d) => d.id).join(", ")}.` });
  const docs = checkDocuments(body.documents);
  if (docs.error) return docs.error;
  const c = cleanClaims(body.claims, ids);
  if (c.error) return json(400, { error: c.error });
  if (!c.claims.length) return json(400, { error: "No valid claims to verify for this domain." });

  const extra = `<claims domain="${body.domain}">\n${JSON.stringify(c.claims, null, 1)}\n</claims>`;
  const task = `## Web app: verification step

Run date: ${runDate()}.

Independently verify each of the ${c.claims.length} claims above against the documents, using the verification-rubric checklist. You see only the claimed status, quote and source on purpose. Return exactly one verdict per claim (${c.claims.map((x) => x.control_id).join(", ")}). final_status must equal the claimed status (upheld) or be weaker (downgraded); never stronger.`;

  return runStage({
    stage: "verify",
    agent: "evidence-verifier",
    schema: VerifyOutput,
    task,
    documents: docs.documents,
    extra,
    normalize: (d) => ({ verdicts: normalizeVerdicts(d.verdicts, c.claims) }),
  });
};

export const config = { path: "/api/verify" };
