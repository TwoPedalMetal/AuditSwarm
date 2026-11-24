import { useEffect, useRef, useState } from "react";
import { DOMAINS, CONTROL_BY_ID, assessorFor } from "../team.js";
import { StatusPill, FictionalNotice, DraftBanner } from "./ui.jsx";
import { STATUS_LABEL, STATUS_ORDER, STEP_LABEL, verdictLabel } from "../format.js";

function Detail({ f, onClose }) {
  const c = CONTROL_BY_ID[f.control_id];
  return (
    <>
      <div className="detail-head">
        <h3>
          Safeguard {f.control_id} <StatusPill status={f.status} />
        </h3>
        <button type="button" className="btn small" onClick={onClose}>
          Close
        </button>
      </div>
      <p>{c?.summary}</p>
      <p className="muted small">Summary written by AuditSwarm; read the official safeguard wording at the CIS site.</p>
      <dl className="facts">
        <dt>Final status</dt>
        <dd>{STATUS_LABEL[f.status]}</dd>
        {f.changes.length > 0 && (
          <>
            <dt>Assessor said</dt>
            <dd>
              {STATUS_LABEL[f.assessor_status]}
              <ul className="changes">
                {f.changes.map((ch, i) => (
                  <li key={i}>
                    <strong>{STEP_LABEL[ch.step]}</strong>: {STATUS_LABEL[ch.from]} → {STATUS_LABEL[ch.to]}. {ch.reason}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt>Evidence quote</dt>
        <dd>{f.evidence_quote ? <blockquote>{f.evidence_quote}</blockquote> : <span className="muted">None given.</span>}</dd>
        <dt>Source document</dt>
        <dd>{f.source_doc || <span className="muted">—</span>}</dd>
        <dt>Assessor rationale</dt>
        <dd>{f.rationale || <span className="muted">—</span>}</dd>
        <dt>Verifier verdict</dt>
        <dd>
          {verdictLabel(f.verification)}
          {f.verification?.reason ? ` — ${f.verification.reason}` : ""}
        </dd>
        <dt>Remediation</dt>
        <dd>{f.remediation || <span className="muted">—</span>}</dd>
        <dt>Confidence</dt>
        <dd>{f.confidence}</dd>
      </dl>
      {f.server_filled && <p className="warn small">The assessor returned no finding for this control; it was filled in as missing.</p>}
    </>
  );
}

export default function Scorecard({ result }) {
  const [selected, setSelected] = useState(null);
  const detailRef = useRef(null);
  const counts = result.stats;
  const f = result.findings.find((x) => x.control_id === selected);
  useEffect(() => {
    if (selected && detailRef.current && window.matchMedia("(max-width: 900px)").matches) detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selected]);

  return (
    <section className="screen" aria-labelledby="score-title">
      <h2 id="score-title">Scorecard</h2>
      <FictionalNotice sample={result.sample} />
      <DraftBanner />
      <div className="legend" aria-label="Status legend">
        {STATUS_ORDER.map((s) => (
          <span key={s} className="legend-item">
            <StatusPill status={s} /> <strong>{counts[s]}</strong>
          </span>
        ))}
        <span className="muted small">
          {counts.rejected_citations} citation{counts.rejected_citations === 1 ? "" : "s"} rejected · {counts.downgrades} verifier downgrade{counts.downgrades === 1 ? "" : "s"} ·{" "}
          {counts.contradictions_applied} contradiction change{counts.contradictions_applied === 1 ? "" : "s"}
        </span>
      </div>
      <div className="score-layout">
        <div className="score-grid">
          {DOMAINS.map((d) => {
            const list = result.findings.filter((x) => x.domain === d.id);
            const a = assessorFor(d.id);
            return (
              <div key={d.id} className="score-domain">
                <h3>
                  {d.label} <span className="muted small">· {a.persona}</span>
                  {counts.failed_domains?.includes(d.id) && <span className="error small"> · assessor failed</span>}
                  {counts.unverified_domains?.includes(d.id) && <span className="warn small"> · not verified</span>}
                </h3>
                <div className="tiles">
                  {list.map((x) => (
                    <button
                      type="button"
                      key={x.control_id}
                      className={`tile st-${x.status} ${selected === x.control_id ? "selected" : ""}`}
                      aria-pressed={selected === x.control_id}
                      onClick={() => setSelected(x.control_id)}
                    >
                      <span className="tile-id">{x.control_id}</span>
                      <span className="tile-status">{STATUS_LABEL[x.status]}</span>
                      {x.changes.length > 0 && <span className="tile-changed">changed</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <aside className="detail panel" ref={detailRef} aria-live="polite">
          {f ? <Detail f={f} onClose={() => setSelected(null)} /> : <p className="muted">Select a safeguard to see the evidence, the verifier's verdict and the fix.</p>}
        </aside>
      </div>
    </section>
  );
}
