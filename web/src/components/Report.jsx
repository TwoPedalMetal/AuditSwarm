import { Markdown, DraftBanner, FictionalNotice } from "./ui.jsx";
import TEAM from "../team.js";
import { buildMarkdown, buildHtml, downloadFile, exportName } from "../exports.js";

export function Contradictions({ list }) {
  if (!list.length) return <p className="muted">No contradictions found between documents.</p>;
  return (
    <ul className="contradictions">
      {list.map((c, i) => (
        <li key={i} className={`panel sev-${c.severity}`}>
          <p>
            <span className={`sev sev-${c.severity}`}>{c.severity}</span> <strong>{c.control_ids.join(", ") || "No control"}</strong>
          </p>
          <p>{c.explanation}</p>
          <div className="quotes">
            <blockquote>
              <span className="muted small">{c.doc_a}</span>
              <br />
              {c.quote_a}
            </blockquote>
            <blockquote>
              <span className="muted small">{c.doc_b}</span>
              <br />
              {c.quote_b}
            </blockquote>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Report({ result }) {
  return (
    <section className="screen" aria-labelledby="report-title">
      <h2 id="report-title">Gap report</h2>
      <FictionalNotice sample={result.sample} />
      <DraftBanner />
      <div className="row wrap">
        <button type="button" className="btn primary" onClick={() => downloadFile(exportName(result, "md"), buildMarkdown(result, TEAM), "text/markdown")}>
          Export Markdown
        </button>
        <button type="button" className="btn" onClick={() => downloadFile(exportName(result, "html"), buildHtml(result, TEAM), "text/html")}>
          Export print-friendly HTML
        </button>
      </div>
      <h3>Executive summary</h3>
      <div className="panel">
        <Markdown text={result.report.executive_summary} />
      </div>
      <h3>Ranked fixes</h3>
      {!result.fixes.length && <p className="muted">No fixes were produced.</p>}
      <ol className="fixes">
        {result.fixes.map((f) => (
          <li key={`${f.rank}-${f.title}`} className="fix panel">
            <h4>
              <span className="rank">{f.rank}</span> {f.title}
            </h4>
            <p className="chips">
              <span className={`chip risk-${f.risk}`}>Risk: {f.risk}</span>
              <span className="chip">Effort: {f.effort}</span>
              <span className="chip">Cost: {f.cost_band || "—"}</span>
              <span className="chip">{f.timeframe || "—"}</span>
              <span className="chip">Owner: {f.owner_role || "—"}</span>
              <span className="chip">Controls: {f.control_ids.join(", ") || "—"}</span>
            </p>
            {f.why && <p>{f.why}</p>}
            {f.steps.length > 0 && (
              <ol className="fix-steps">
                {f.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
      <h3>Contradictions</h3>
      <Contradictions list={result.contradictions} />
      {result.report.report_markdown && (
        <details className="panel narrative">
          <summary>Full narrative report (model-written; the Scorecard tab is authoritative for statuses)</summary>
          <Markdown text={result.report.report_markdown} />
        </details>
      )}
    </section>
  );
}
