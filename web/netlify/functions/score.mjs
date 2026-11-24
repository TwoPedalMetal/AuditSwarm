// POST /api/score  { sample_id, findings: [{control_id, status, evidence_quote, source_doc}], contradictions }
// Compares a run on a sample company with the answer key. No model call, but still
// password-gated. This is the ONLY file that imports the answer key, and it runs server-side
// only, so the key never reaches a prompt or the browser bundle.
import { readRequest, json } from "../lib/claude.mjs";
import { cleanClaims, cleanContradictions } from "../lib/normalize.mjs";
import { scoreRun } from "../lib/scoring.mjs";
import { CONTROL_IDS } from "../lib/team.mjs";
import answerKey from "../lib/generated/answer-key.json" with { type: "json" };

export default async (req) => {
  const { body, error } = await readRequest(req, { needsKey: false });
  if (error) return error;
  const sampleKey = typeof body.sample_id === "string" && Object.hasOwn(answerKey.samples, body.sample_id) ? answerKey.samples[body.sample_id] : null;
  if (!sampleKey) return json(400, { error: "Unknown sample_id: scoring works only for the built-in sample companies." });
  const f = cleanClaims(body.findings, CONTROL_IDS);
  if (f.error) return json(400, { error: f.error.replace("claims", "findings") });
  const k = cleanContradictions(body.contradictions, CONTROL_IDS);
  if (k.error) return json(400, { error: k.error });
  return json(200, scoreRun(sampleKey, f.claims, k.contradictions));
};

export const config = { path: "/api/score" };
