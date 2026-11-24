// Server-only view of the generated team (prompts + framework). Never imported by the browser.
import team from "./generated/team-server.json" with { type: "json" };

export const TEAM = team;
export const AGENTS = team.agents;
export const DOMAINS = team.framework.domains;
export const CONTROLS = team.framework.controls;
export const CONTROL_IDS = CONTROLS.map((c) => c.id);
export const DOMAIN_IDS = DOMAINS.map((d) => d.id);

// Control IDs of one domain, in framework order; [] for an unknown domain.
export const controlsIn = (domain) => CONTROLS.filter((c) => c.domain === domain).map((c) => c.id);
export const assessorFor = (domain) => DOMAINS.find((d) => d.id === domain)?.agent;
