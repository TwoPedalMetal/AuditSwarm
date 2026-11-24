// The browser-safe team roster produced by `npm run team` (web/scripts/build-team.mjs).
// It holds names, personas, models and the framework's own summaries; never prompts or the answer key.
import TEAM from "./generated/team.json";

export default TEAM;
export const DOMAINS = TEAM.framework.domains;
export const CONTROLS = TEAM.framework.controls;
export const CONTROL_BY_ID = Object.fromEntries(CONTROLS.map((c) => [c.id, c]));
export const DOMAIN_BY_ID = Object.fromEntries(DOMAINS.map((d) => [d.id, d]));
export const SAMPLES = TEAM.samples || [];

const byRole = (role) => TEAM.agents.find((a) => a.role === role) || { name: role, persona: role, title: role, model: "sonnet", color: "grey" };
export const ROLES = {
  scoping: byRole("scoping"),
  verifier: byRole("verifier"),
  consistency: byRole("consistency"),
  planner: byRole("planner"),
  report: byRole("report"),
};
export function assessorFor(domainId) {
  const d = DOMAIN_BY_ID[domainId];
  return (
    TEAM.agents.find((a) => a.role === "assessor" && a.domain === domainId) ||
    TEAM.agents.find((a) => a.name === d?.agent) || { name: d?.agent || domainId, persona: d?.label || domainId, title: "Assessor", model: "sonnet", color: "grey" }
  );
}
// "Coquina Bay Dental (fictional)" → "Coquina Bay Dental"; the badge says "Fictional company".
export const sampleName = (s) => String(s?.label || "").replace(/\s*\(fictional[^)]*\)\s*$/i, "");
