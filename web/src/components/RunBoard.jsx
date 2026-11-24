import { DOMAINS, ROLES, assessorFor } from "../team.js";
import { Avatar, ModelBadge, FictionalNotice } from "./ui.jsx";
import { fmtInt, fmtMs } from "../format.js";

const CALL_STATE = { queued: "Queued", running: "Working", retrying: "Retrying", done: "Done", failed: "Failed", stopped: "Stopped" };
const PHASE_LABEL = {
  starting: "Starting…", scope: "Wave 1 · scoping", assess: "Wave 2 · assessing", citation: "Wave 3 · citation check",
  verify: "Wave 4 · verifying", consistency: "Wave 5 · consistency + gap plan", report: "Wave 6 · report",
  score: "Scoring against the answer key", done: "Done", stopped: "Stopped", failed: "Failed", baseline: "Running",
};

function CallMeta({ rec }) {
  if (!rec) return <span className="state s-waiting">Waiting</span>;
  return (
    <>
      <span className={`state s-${rec.status}`}>{CALL_STATE[rec.status] || rec.status}</span>
      <span className="meta">
        {fmtInt(rec.output_tokens)} output tokens
        {rec.ms ? ` · ${fmtMs(rec.ms)}` : ""}
        {rec.retries ? ` · ${rec.retries} ${rec.retries === 1 ? "retry" : "retries"}` : ""}
      </span>
      {rec.error && <span className={rec.status === "failed" ? "error small" : "warn small"}>{rec.error}</span>}
    </>
  );
}

function StageCard({ wave, agent, label, rec, skipped }) {
  return (
    <div className={`stage-card panel ${rec?.status ? `is-${rec.status}` : ""}`}>
      <div className="stage-top">
        <Avatar agent={agent} />
        <div className="who">
          <span className="wave">{wave}</span>
          <strong>
            {agent.persona} · {label}
          </strong>
          <span className="muted small">{agent.title}</span>
        </div>
        <ModelBadge model={rec?.tier || agent.model} fast={rec?.fast} />
      </div>
      <div className="stage-status">{skipped ? <span className="state s-waiting">Skipped</span> : <CallMeta rec={rec} />}</div>
    </div>
  );
}

const DOMAIN_PHASE = { waiting: "Waiting", assessing: "Assessing", citation: "Citation check", verifying: "Verifying", done: "Done", failed: "Failed" };

function DomainCard({ domain, snap }) {
  const agent = assessorFor(domain.id);
  const d = snap?.domains?.[domain.id] || { phase: "waiting" };
  const assess = snap?.calls?.[`assess:${domain.id}`];
  const verify = snap?.calls?.[`verify:${domain.id}`];
  const phase = d.phase;
  const retries = (assess?.retries || 0) + (verify?.retries || 0);
  const steps = ["assessing", "citation", "verifying", "done"];
  const idx = phase === "failed" ? -1 : steps.indexOf(phase);
  return (
    <div className={`domain-card panel ph-${phase}`}>
      <div className="stage-top">
        <Avatar agent={agent} />
        <div className="who">
          <strong>{agent.persona}</strong>
          <span className="muted small">{agent.title}</span>
          <span className="small">{domain.label}</span>
        </div>
        <ModelBadge model={assess?.tier || agent.model} fast={assess?.fast} />
      </div>
      <ol className="steps" aria-label={`${domain.label} progress`}>
        {steps.map((s, i) => (
          <li key={s} className={idx > i || phase === "done" ? "past" : idx === i ? "now" : ""}>
            {s === "verifying" ? `Verifying (${ROLES.verifier.persona})` : DOMAIN_PHASE[s]}
          </li>
        ))}
      </ol>
      <p className={`state s-${phase === "failed" ? "failed" : phase === "done" ? "done" : assess?.status || "waiting"}`}>
        {phase === "verifying" ? `${ROLES.verifier.persona} is verifying` : DOMAIN_PHASE[phase]}
        {phase === "assessing" && assess?.status === "queued" ? " (queued)" : ""}
        {phase === "assessing" && assess?.status === "retrying" ? " (retrying)" : ""}
      </p>
      <p className="meta">
        {fmtInt((assess?.output_tokens || 0) + (verify?.output_tokens || 0))} output tokens
        {retries ? ` · ${retries} ${retries === 1 ? "retry" : "retries"}` : ""}
        {d.rejected ? ` · ${d.rejected} citation${d.rejected > 1 ? "s" : ""} rejected` : ""}
        {d.downgrades ? ` · ${d.downgrades} downgraded` : ""}
        {d.verify === "skipped" && phase === "done" ? " · nothing to verify" : ""}
      </p>
      {assess?.error && <p className={assess.status === "failed" ? "error small" : "warn small"}>{assess.error}</p>}
      {d.error && phase === "done" && <p className="warn small">{d.error}</p>}
      {phase === "failed" && <p className="error small">Assessor failed; this domain's controls are marked not evidenced.</p>}
    </div>
  );
}

export default function RunBoard({ run, onStop, onGo }) {
  const s = run.swarmSnap;
  const b = run.baselineSnap;
  return (
    <section className="screen" aria-labelledby="board-title">
      <div className="board-head">
        <div>
          <h2 id="board-title">Live run</h2>
          <p className="muted" aria-live="polite">
            {run.mode === "baseline" ? "Baseline only" : `Swarm: ${PHASE_LABEL[s?.phase] || "…"}`}
            {b ? ` · Baseline: ${PHASE_LABEL[b.phase] || "…"}` : ""}
          </p>
        </div>
        <div className="row wrap">
          {run.running ? (
            <button type="button" className="btn danger" onClick={onStop}>
              Stop
            </button>
          ) : (
            <>
              {run.swarm && (
                <button type="button" className="btn primary" onClick={() => onGo("scorecard")}>
                  View scorecard
                </button>
              )}
              {run.swarm && run.baseline && (
                <button type="button" className="btn" onClick={() => onGo("compare")}>
                  Compare with baseline
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <FictionalNotice sample={run.sample} />
      {run.error && (
        <p className="error" role="alert">
          {run.error}
        </p>
      )}
      {s?.notes?.map((n) => (
        <p key={n} className="warn">
          {n}
        </p>
      ))}

      {run.mode !== "baseline" && (
        <>
          <div className="stage-row">
            <StageCard wave="Wave 1" agent={ROLES.scoping} label="scoping" rec={s?.calls?.scope} />
          </div>
          <h3 className="wave-title">Waves 2–4 · assess, citation check, verify</h3>
          <div className="domain-grid">
            {DOMAINS.map((d) => (
              <DomainCard key={d.id} domain={d} snap={s} />
            ))}
          </div>
          <h3 className="wave-title">Waves 5–6 · consistency, gap plan, report</h3>
          <div className="stage-row">
            <StageCard wave="Wave 5" agent={ROLES.consistency} label="consistency" rec={s?.calls?.consistency} />
            <StageCard wave="Wave 5" agent={ROLES.planner} label="gap plan" rec={s?.calls?.plan} />
            <StageCard wave="Wave 6" agent={ROLES.report} label="report" rec={s?.calls?.report} />
          </div>
        </>
      )}
      {b && (
        <>
          <h3 className="wave-title">Baseline · one Opus call</h3>
          <div className="stage-row">
            <StageCard wave="Baseline" agent={{ persona: "Baseline", title: "Single-call audit, same inputs", model: "opus", color: "grey" }} label="all 32 controls" rec={b.calls?.baseline} />
          </div>
        </>
      )}
    </section>
  );
}
