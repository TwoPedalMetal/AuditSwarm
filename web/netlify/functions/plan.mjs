// POST /api/plan  { findings: Finding[] (final statuses), contradictions }
// The gap planner ranks fixes for every safeguard that is not met.
import { readRequest, runStage, json } from "../lib/claude.mjs";
import { PlanOutput } from "../lib/schemas.mjs";
import { cleanFindings, cleanContradictions, normalizePlan } from "../lib/normalize.mjs";
import { CONTROL_IDS } from "../lib/team.mjs";

export default async (req) => {
  const { body, error } = await readRequest(req);
  if (error) return error;
  const f = cleanFindings(body.findings, CONTROL_IDS);
  if (f.error) return json(400, { error: f.error });
  if (!f.findings.length) return json(400, { error: "findings are required." });
  const k = cleanContradictions(body.contradictions, CONTROL_IDS);
  if (k.error) return json(400, { error: k.error });
  const notMet = f.findings.filter((x) => x.status !== "met").map((x) => x.control_id);

  const extra = `<final_findings>\n${JSON.stringify(f.findings, null, 1)}\n</final_findings>\n\n<contradictions>\n${JSON.stringify(k.contradictions, null, 1)}\n</contradictions>`;
  const task = `## Web app: planning step

These are the final, verified statuses; don't change them. Build a ranked remediation plan with your remediation-prioritization skill. Every safeguard that is not met (${notMet.join(", ") || "none"}) must appear in at least one fix's control_ids. Group related safeguards into one fix where one action solves them. Return [] if every safeguard is met.

Keep it short so the call finishes inside the app's time limit: at most 8 fixes; "why" 25 words or fewer; at most 3 steps per fix, each 15 words or fewer.`;

  return runStage({
    stage: "plan",
    agent: "gap-planner",
    schema: PlanOutput,
    task,
    extra,
    normalize: (d) => normalizePlan(d, CONTROL_IDS),
  });
};

export const config = { path: "/api/plan" };
