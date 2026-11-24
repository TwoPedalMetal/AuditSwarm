import { fmtInt, fmtMs, fmtUsd } from "../format.js";

const STAGE_LABEL = { scope: "Scope", assess: "Assess", verify: "Verify", consistency: "Consistency", plan: "Plan", report: "Report", baseline: "Baseline" };

export function StageTokens({ summary }) {
  const rows = Object.entries(summary.tokens_by_stage);
  if (!rows.length) return null;
  return (
    <div className="table-wrap">
      <table className="data">
        <caption>Tokens by stage</caption>
        <thead>
          <tr>
            <th scope="col">Stage</th>
            <th scope="col">Input</th>
            <th scope="col">Cache read</th>
            <th scope="col">Cache write</th>
            <th scope="col">Output</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([stage, u]) => (
            <tr key={stage}>
              <th scope="row">{STAGE_LABEL[stage] || stage}</th>
              <td>{fmtInt(u.input)}</td>
              <td>{fmtInt(u.cache_read)}</td>
              <td>{fmtInt(u.cache_write)}</td>
              <td>{fmtInt(u.output)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function summaryFacts(result) {
  const s = result.summary;
  const t = s.tokens_total;
  const facts = [
    ["Duration", fmtMs(s.duration_ms)],
    ["Calls (incl. retries)", `${s.calls}${s.retries ? ` (${s.retries} ${s.retries === 1 ? "retry" : "retries"})` : ""}`],
    ["Tokens in / cache read / cache write / out", `${fmtInt(t.input)} / ${fmtInt(t.cache_read)} / ${fmtInt(t.cache_write)} / ${fmtInt(t.output)}`],
    ["Estimated cost", `${fmtUsd(s.cost_usd)}${s.unbilled_failures ? " (excludes failed calls)" : ""}`],
  ];
  if (result.kind === "swarm") {
    facts.push(["Citations rejected", String(s.rejected_citations)], ["Verifier downgrades", String(s.downgrades)], ["Contradictions found / applied", `${s.contradictions} / ${s.contradictions_applied}`]);
  } else {
    facts.push(["Citations that would fail the check", String(s.would_fail_citations)], ["Contradictions found", String(s.contradictions)]);
  }
  if (result.score && !result.score.error) facts.push(["Agreement with answer key", `${result.score.agreement.matched}/${result.score.agreement.total} (${result.score.agreement.pct}%)`]);
  if (result.score?.error) facts.push(["Agreement with answer key", `Scoring failed: ${result.score.error}`]);
  return facts;
}

export default function RunSummary({ result, title = "Run summary" }) {
  return (
    <div className="panel summary">
      <h3>{title}</h3>
      <dl className="facts">
        {summaryFacts(result).map(([k, v]) => (
          <div key={k} className="fact">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <StageTokens summary={result.summary} />
      <p className="muted small">Cost is an estimate from list prices per model tier; check the Claude Console for actual billing.</p>
    </div>
  );
}
