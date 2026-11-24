import { ExternalLink } from "./ui.jsx";

const GROUPS = [
  ["Framework", [
    ["https://www.cisecurity.org/controls/v8-1", "CIS Critical Security Controls v8.1", "The official safeguard wording. AuditSwarm stores only safeguard IDs and its own summaries."],
    ["https://www.cisecurity.org/terms-and-conditions-table-of-contents", "CIS terms and license", "CIS Controls are licensed CC BY-NC-ND 4.0; read the terms before reusing them."],
    ["https://creativecommons.org/licenses/by-nc-nd/4.0/", "CC BY-NC-ND 4.0", "The Creative Commons license the CIS Controls are published under."],
  ]],
  ["Claude Code", [
    ["https://code.claude.com/docs/en/sub-agents", "Subagents", "How the agent team in .claude/agents is defined."],
    ["https://code.claude.com/docs/en/skills", "Skills", "How the shared rubric and audit skills are packaged."],
  ]],
  ["Claude API", [
    ["https://platform.claude.com/docs/en/build-with-claude/structured-outputs", "Structured outputs", "Every agent returns JSON that matches a schema."],
    ["https://platform.claude.com/docs/en/build-with-claude/prompt-caching", "Prompt caching", "Why repeated rubric text is cheaper on later calls."],
    ["https://platform.claude.com/docs/en/about-claude/models/overview", "Models overview", "The Opus, Sonnet and Haiku tiers the agents use."],
  ]],
  ["Netlify", [
    ["https://docs.netlify.com/build/functions/overview/", "Functions overview", "Every Claude call runs in a function, so the API key never reaches the browser."],
    ["https://docs.netlify.com/build/functions/configuration/", "Functions configuration and limits", "Body size and execution-time limits that shape the input limits."],
  ]],
  ["This project", [
    ["https://github.com/TwoPedalMetal/AuditSwarm", "AuditSwarm source code", "The agents, skills, samples and this app (the repository may be private)."],
    ["https://github.com/fenago/Experts21", "Experts21 guide", "The multi-agent web app pattern this project builds on."],
  ]],
];

export default function Resources() {
  return (
    <section className="screen" aria-labelledby="res-title">
      <h2 id="res-title">Resources</h2>
      <p className="muted">Every link this project relies on. Links open in a new tab.</p>
      <div className="res-grid">
        {GROUPS.map(([title, links]) => (
          <div key={title} className="panel">
            <h3>{title}</h3>
            <ul className="res-list">
              {links.map(([href, label, note]) => (
                <li key={href}>
                  <ExternalLink href={href}>{label}</ExternalLink>
                  <span className="muted small">{note}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
