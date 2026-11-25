import { CONTROLS, DOMAIN_BY_ID } from "../team.js";
import { StatusPill, FictionalNotice, DraftBanner } from "./ui.jsx";
import { summaryFacts, StageTokens } from "./Summary.jsx";

function Mark({ ok }) {
  return <span className={ok ? "mark-yes" : "mark-no"}>{ok ? "✓ detected" : "✗ missed"}</span>;
}

export default function Compare({ swarm, baseline, running, onRunBaseline }) {
  if (!swarm) return <section className="screen"><h2>Compare</h2><p className="muted">Run the swarm first.</p></section>;
  if (!baseline) {
    return (
      <section className="screen" aria-labelledby="cmp-title">
        <h2 id="cmp-title">Compare</h2>
        <FictionalNotice sample={swarm.sample} />
        <p>The baseline hasn't run for this input yet. It is one Opus call on the same documents.</p>
        {onRunBaseline ? (
          <button type="button" className="btn primary" disabled={running} onClick={onRunBaseline}>
            Run the baseline on the same documents
          </button>
        ) : (
          <p className="muted">The baseline wasn't run for this saved run. Running it needs the app password, and for uploaded policies the original documents.</p>
        )}
      </section>
    );
  }
  const sFacts = summaryFacts(swarm);
  const bFacts = summaryFacts(baseline);
  const bById = Object.fromEntries(baseline.findings.map((f) => [f.control_id, f]));
  const expected = Object.fromEntries((swarm.score?.per_control || baseline.score?.per_control || []).map((p) => [p.control_id, p.expected]));
  const hasKey = Object.keys(expected).length > 0;
  const diffs = swarm.findings.filter((f) => bById[f.control_id]?.status !== f.status).length;
  const flaws = swarm.score?.flaws || [];
  const bFlaws = Object.fromEntries((baseline.score?.flaws || []).map((f) => [f.id, f.detected]));
  const bs = baseline.summary;

  return (
    <section className="screen" aria-labelledby="cmp-title">
      <h2 id="cmp-title">Swarm vs single-call baseline</h2>
      <FictionalNotice sample={swarm.sample} />
      <DraftBanner />
      <p className="fairness">
        <strong>Is this fair?</strong> Both runs get the same documents, the same 32 safeguards, the same rubric and skills text, and the same output
        schema. The only difference is the architecture: the swarm splits the work across a scoping lead, eight domain assessors, a code-only citation
        check, an independent verifier, a consistency checker, a planner and a report writer, while the baseline answers everything in one call. The
        baseline ran on {bs.model || "the Opus tier"} at {bs.effort ? `${bs.effort} effort` : "the effort the server reports (not reported for this run)"},{" "}
        {bs.fast ? "fast" : "standard"} speed. Durations were measured while both runs shared the same 4-call concurrency cap. The baseline is scored on
        its raw statuses; the citation-check numbers below only show how many of its quotes would have failed the swarm's check.
      </p>

      <div className="compare-cols">
        {[
          ["Swarm", sFacts, swarm],
          ["Baseline", bFacts, baseline],
        ].map(([name, facts, r]) => (
          <div key={name} className="panel summary">
            <h3>{name}</h3>
            <dl className="facts">
              {facts.map(([k, v]) => (
                <div key={k} className="fact">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {name === "Baseline" && (
                <div className="fact">
                  <dt>Statuses raw → after citation check</dt>
                  <dd>
                    met {r.stats.met} → {r.stats.checked_counts.met}, partial {r.stats.partial} → {r.stats.checked_counts.partial}
                  </dd>
                </div>
              )}
            </dl>
            <StageTokens summary={r.summary} />
          </div>
        ))}
      </div>

      {flaws.length > 0 && (
        <>
          <h3>Planted flaws</h3>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Flaw</th>
                  <th scope="col">Swarm</th>
                  <th scope="col">Baseline</th>
                </tr>
              </thead>
              <tbody>
                {flaws.map((f) => (
                  <tr key={f.id}>
                    <td>
                      {f.description}
                      {f.type ? <span className="muted small"> ({f.type})</span> : null}
                    </td>
                    <td>
                      <Mark ok={f.detected} />
                    </td>
                    <td>{f.id in bFlaws ? <Mark ok={bFlaws[f.id]} /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {(swarm.score?.error || baseline.score?.error) && <p className="warn">Scoring: {swarm.score?.error || baseline.score?.error}</p>}

      <h3>Per-safeguard statuses</h3>
      <p className="muted">
        {diffs} of {swarm.findings.length} safeguards differ (highlighted).{hasKey ? " “Expected” comes from the server-side answer key for this sample." : ""}
      </p>
      <div className="table-wrap">
        <table className="data compare-table">
          <thead>
            <tr>
              <th scope="col">Safeguard</th>
              <th scope="col">Domain</th>
              {hasKey && <th scope="col">Expected</th>}
              <th scope="col">Swarm</th>
              <th scope="col">Baseline</th>
            </tr>
          </thead>
          <tbody>
            {CONTROLS.map((c) => {
              const s = swarm.findings.find((f) => f.control_id === c.id);
              const b = bById[c.id];
              const differ = s?.status !== b?.status;
              return (
                <tr key={c.id} className={differ ? "diff" : ""}>
                  <th scope="row">
                    {c.id}
                    {differ && <span className="sr-only"> (differs)</span>}
                  </th>
                  <td>{DOMAIN_BY_ID[c.domain]?.label}</td>
                  {hasKey && <td>{expected[c.id] ? <StatusPill status={expected[c.id]} /> : "—"}</td>}
                  <td>
                    {s && <StatusPill status={s.status} />}
                    {hasKey && s && expected[c.id] && <span className={s.status === expected[c.id] ? "mark-yes" : "mark-no"}>{s.status === expected[c.id] ? " ✓" : " ✗"}</span>}
                  </td>
                  <td>
                    {b && <StatusPill status={b.status} />}
                    {hasKey && b && expected[c.id] && <span className={b.status === expected[c.id] ? "mark-yes" : "mark-no"}>{b.status === expected[c.id] ? " ✓" : " ✗"}</span>}
                    {b?.would_fail && <span className="warn small"> citation would fail</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
