import { useRef, useState } from "react";
import TEAM, { SAMPLES, sampleName } from "./team.js";
import { getPassword, setPassword, ApiError } from "./api.js";
import { runSwarm, runBaseline } from "./pipeline.js";
import Gate from "./components/Gate.jsx";
import InputScreen from "./components/InputScreen.jsx";
import RunBoard from "./components/RunBoard.jsx";
import Scorecard from "./components/Scorecard.jsx";
import Report from "./components/Report.jsx";
import Compare from "./components/Compare.jsx";
import Resources from "./components/Resources.jsx";
import RunSummary from "./components/Summary.jsx";
import { FictionalBadge } from "./components/ui.jsx";

const TABS = [
  ["input", "1. Input"],
  ["run", "2. Live run"],
  ["scorecard", "3. Scorecard"],
  ["report", "4. Gap report"],
  ["compare", "5. Compare"],
  ["resources", "Resources"],
];

const isPasswordError = (err) => err instanceof ApiError && (err.code === "password_required" || err.status === 401);

export default function App() {
  const [authed, setAuthed] = useState(() => Boolean(getPassword()));
  const [gateReason, setGateReason] = useState("");
  const [screen, setScreen] = useState("input");
  const [input, setInput] = useState({ mode: "sample", sampleId: SAMPLES[0]?.id || "", docs: [] });
  const [run, setRun] = useState(null);
  const abortRef = useRef(null);

  const available = {
    input: true,
    run: Boolean(run),
    scorecard: Boolean(run?.swarm),
    report: Boolean(run?.swarm),
    compare: Boolean(run?.swarm),
    resources: true,
  };

  function lockOut() {
    setPassword("");
    setAuthed(false);
    setGateReason("The server asked for the password again. Enter it, then start the run again.");
  }

  async function execute(documents, { swarm: doSwarm, baseline: doBaseline, sample, keep }) {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRun((r) => ({
      ...(keep ? r : { swarm: null, baseline: null, swarmSnap: null, baselineSnap: null }),
      mode: doSwarm && doBaseline ? "compare" : doSwarm ? "swarm" : "baseline",
      sample,
      documents,
      running: true,
      error: "",
      ...(doBaseline ? { baseline: null, baselineSnap: null } : {}),
    }));
    setScreen("run");
    const opts = (snapKey) => ({ team: TEAM, sample, signal: ctrl.signal, onEvent: (_e, snap) => setRun((r) => ({ ...r, [snapKey]: snap })) });
    const jobs = [];
    if (doSwarm) jobs.push(runSwarm(documents, opts("swarmSnap")).then((res) => setRun((r) => ({ ...r, swarm: res }))));
    if (doBaseline) jobs.push(runBaseline(documents, opts("baselineSnap")).then((res) => setRun((r) => ({ ...r, baseline: res }))));
    const settled = await Promise.allSettled(jobs);
    const errors = settled.filter((s) => s.status === "rejected").map((s) => s.reason);
    let error = "";
    if (errors.some(isPasswordError)) {
      ctrl.abort();
      lockOut();
      error = "The run stopped because the password was rejected.";
    } else if (errors.some((e) => e?.name === "AbortError")) error = "The run was stopped.";
    else if (errors.length) error = errors.map((e) => e?.message || "The run failed.").join(" · ");
    setRun((r) => ({ ...r, running: false, error }));
    abortRef.current = null;
  }

  function onRun(documents, compare) {
    const sample = input.mode === "sample" ? SAMPLES.find((s) => s.id === input.sampleId) || null : null;
    execute(documents, { swarm: true, baseline: compare, sample: sample ? { id: sample.id, label: sampleName(sample), fictional: Boolean(sample.fictional) } : null });
  }

  const running = Boolean(run?.running);
  const sample = run?.sample || null;

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <h1>AuditSwarm</h1>
          <p>Multi-agent security policy audit against CIS Controls v8.1 IG1</p>
        </div>
        {sample?.fictional && screen !== "input" && screen !== "resources" && (
          <p className="top-fictional">
            <FictionalBadge /> <span>{sample.label}</span>
          </p>
        )}
      </header>
      <nav className="tabs" aria-label="Steps">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab ${screen === id ? "on" : ""}`}
            aria-current={screen === id ? "page" : undefined}
            disabled={!available[id] || (!authed && id !== "resources")}
            onClick={() => setScreen(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="main">
        {screen === "resources" ? (
          <Resources />
        ) : !authed ? (
          <Gate
            reason={gateReason}
            onUnlocked={() => {
              setAuthed(true);
              setGateReason("");
            }}
          />
        ) : (
          <>
            {screen === "input" && <InputScreen input={input} setInput={setInput} onRun={onRun} busy={running} />}
            {screen === "run" && run && <RunBoard run={run} onStop={() => abortRef.current?.abort()} onGo={setScreen} />}
            {screen === "scorecard" && run?.swarm && <Scorecard result={run.swarm} />}
            {screen === "report" && run?.swarm && (
              <>
                <Report result={run.swarm} />
                <RunSummary result={run.swarm} />
              </>
            )}
            {screen === "compare" && run?.swarm && (
              <Compare
                swarm={run.swarm}
                baseline={run.baseline}
                running={running}
                onRunBaseline={() => execute(run.documents, { swarm: false, baseline: true, sample: run.sample, keep: true })}
              />
            )}
          </>
        )}
      </main>
      <footer className="foot">
        Fictional sample data · Draft for human review – not an attestation · CIS Controls® © CIS, CC BY-NC-ND 4.0 — this app stores only safeguard IDs and
        its own summaries ·{" "}
        <button type="button" className="linkish" onClick={() => setScreen("resources")}>
          Resources
        </button>
      </footer>
    </div>
  );
}
