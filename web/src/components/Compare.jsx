import { CONTROLS, DOMAIN_BY_ID } from "../team.js";
import { StatusPill, FictionalNotice, DraftBanner } from "./ui.jsx";
import { summaryFacts, StageTokens } from "./Summary.jsx";
import { attributeMisses } from "../analysis.js";

const STEP_LABEL = { assessor: "Assessor's first answer", citation: "Citation check (code)", verifier: "Verifier (Vera)", contradiction: "Contradiction rule (code)", failed: "Assessor call failed" };

function MissBreakdown({ swarm, baseline }) {
  const misses = attributeMisses(swarm);
  if (!swarm.score?.per_control?.length) return null;
  const bPer = Object.fromEntries((baseline?.score?.per_control || []).map((p) => [p.control_id, p]));
  const counts = misses.reduce((m, x) => ((m[x.stage] = (m[x.stage] || 0) + 1), m), {});
  return (
    <>
      <h3>Why the swarm missed</h3>
      {misses.length === 0 ? (
        <p className="muted">The swarm matched the answer key on every safeguard.</p>
      ) : (
        <>
          <p className="muted">
            {misses.length} miss{misses.length === 1 ? "" : "es"}, by the step where the answer went wrong:{" "}
            {Object.entries(counts)
              .map(([k, n]) => `${STEP_LABEL[k] || k} ${n}`)
              .join(" · ")}
            . A miss at a later step means the assessor's first answer was right and a check changed it.
          </p>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Safeguard</th>
                  <th scope="col">Expected</th>
                  <th scope="col">Assessor said</th>
                  <th scope="col">Final</th>
                  <th scope="col">Went wrong at</th>
                  <th scope="col">Baseline</th>
                </tr>
              </thead>
              <tbody>
                {misses.map((m) => (
                  <tr key={m.control_id}>
                    <th scope="row">{m.control_id}</th>
                    <td>
                      <StatusPill status={m.expected} />
                      {m.also_accept.length > 0 && <span className="muted small"> or {m.also_accept.join(", ")}</span>}
                    </td>
                    <td>{m.assessor ? <StatusPill status={m.assessor} /> : "—"}</td>
                    <td>
                      <StatusPill status={m.final} />
                    </td>
                    <td>
                      <strong>{STEP_LABEL[m.stage] || m.stage}</strong>
                      {m.stage !== "assessor" && m.changes.length > 0 && <div className="muted small">{m.changes[m.changes.length - 1].reason}</div>}
                    </td>
                    <td>{bPer[m.control_id] ? <Mark ok={bPer[m.control_id].match} labels={["✓ right", "✗ wrong"]} /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Mark({ ok, labels = ["✓ detected", "✗ missed"] }) {
  return <span className={ok ? "mark-yes" : "mark-no"}>{ok ? labels[0] : labels[1]}</span>;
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
  // ✓/✗ come from the server's score, which also counts statuses the key accepts (also_accept).
  const sOk = Object.fromEntries((swarm.score?.per_control || []).map((p) => [p.control_id, p.match]));
  const bOk = Object.fromEntries((baseline.score?.per_control || []).map((p) => [p.control_id, p.match]));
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
      {swarm.score?.rescored && <p className="muted small">Scores were recalculated against the current answer key when this saved run was opened.</p>}

      <MissBreakdown swarm={swarm} baseline={baseline} />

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
                    {hasKey && s && c.id in sOk && <span className={sOk[c.id] ? "mark-yes" : "mark-no"}>{sOk[c.id] ? " ✓" : " ✗"}</span>}
                  </td>
                  <td>
                    {b && <StatusPill status={b.status} />}
                    {hasKey && b && c.id in bOk && <span className={bOk[c.id] ? "mark-yes" : "mark-no"}>{bOk[c.id] ? " ✓" : " ✗"}</span>}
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
