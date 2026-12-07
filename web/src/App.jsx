import { useEffect, useRef, useState } from "react";
import TEAM, { SAMPLES, sampleName } from "./team.js";
import { getPassword, setPassword, ApiError } from "./api.js";
import { runSwarm, runBaseline, rescore } from "./pipeline.js";
import Gate from "./components/Gate.jsx";
import InputScreen from "./components/InputScreen.jsx";
import RunBoard from "./components/RunBoard.jsx";
import Scorecard from "./components/Scorecard.jsx";
import Report from "./components/Report.jsx";
import Compare from "./components/Compare.jsx";
import Resources from "./components/Resources.jsx";
import RunSummary from "./components/Summary.jsx";
import { FictionalBadge } from "./components/ui.jsx";
import { SavedBanner } from "./components/SavedRuns.jsx";
import { saveRun, loadRun, featureRun, history as savedHistory, forget, tokenFor, normalizeCode, formatCode } from "./savedRuns.js";

const TABS = [
  ["input", "1. Input"],
  ["run", "2. Live run"],
  ["scorecard", "3. Scorecard"],
  ["report", "4. Gap report"],
  ["compare", "5. Compare"],
  ["resources", "Resources"],
];

// Screens a saved run can show without the password (viewing it makes no API calls).
const VIEWABLE = new Set(["run", "scorecard", "report", "compare"]);

const isPasswordError = (err) => err instanceof ApiError && (err.code === "password_required" || err.status === 401);

export default function App() {
  const [authed, setAuthed] = useState(() => Boolean(getPassword()));
  const [gateReason, setGateReason] = useState("");
  const [screen, setScreen] = useState("input");
  const [input, setInput] = useState({ mode: "sample", sampleId: SAMPLES[0]?.id || "", docs: [] });
  const [run, setRun] = useState(null);
  const abortRef = useRef(null);
  const [saveOwn, setSaveOwn] = useState(false);
  const [myRuns, setMyRuns] = useState(() => savedHistory());
  const [notice, setNotice] = useState("");

  // A link like /?run=XXXX-XXXX-XXXX opens that saved run.
  useEffect(() => {
    const code = normalizeCode(new URLSearchParams(window.location.search).get("run"));
    if (code) openSaved(code);
  }, []);

  // Save a finished run once (and again after the baseline is added to it).
  useEffect(() => {
    if (run && !run.running && run.needsSave && run.swarm) persist(run);
  }, [run?.running, run?.needsSave]);

  function setUrlCode(code) {
    try {
      window.history.replaceState(null, "", code ? `?run=${formatCode(code)}` : window.location.pathname);
    } catch {
      /* not fatal */
    }
  }

  async function persist(r) {
    setRun((x) => ({ ...x, needsSave: false, saved: { ...x.saved, status: "saving", error: "" } }));
    try {
      const prev = r.saved?.code && r.saved?.token ? r.saved : null; // no token: save as a new run
      const data = await saveRun(r, prev);
      setRun((x) => ({ ...x, saved: { ...x.saved, code: data.code, token: data.token, status: "saved" } }));
      setMyRuns(savedHistory());
      setUrlCode(data.code);
    } catch (err) {
      if (isPasswordError(err)) lockOut();
      setRun((x) => ({ ...x, saved: { ...x.saved, status: "error", error: err?.message || "Saving failed." } }));
    }
  }

  async function openSaved(code) {
    setNotice("");
    try {
      const d = await loadRun(code);
      const r = d.run || {};
      if (!r.swarm) throw new Error("That saved run has no results.");
      const def = r.sample ? SAMPLES.find((x) => x.id === r.sample.id) : null;
      setRun({
        mode: r.mode || (r.baseline ? "compare" : "swarm"),
        sample: r.sample || null,
        // Sample documents come back from the app bundle; uploaded documents were never stored.
        documents: def ? def.documents.map(({ name, text }) => ({ name, text })) : [],
        swarm: r.swarm,
        baseline: r.baseline || null,
        swarmSnap: r.swarmSnap || null,
        baselineSnap: r.baselineSnap || null,
        running: false,
        error: "",
        loaded: true,
        saved: { code: d.code, token: tokenFor(d.code), status: "saved", featured: Boolean(d.featured) },
      });
      setUrlCode(d.code);
      setScreen("scorecard");
      // With the password, re-score sample runs against the current answer key (free: no
      // Claude call). Without it, the scores stored when the run was saved are shown.
      if (authed && r.sample?.id) {
        const [swarm, baseline] = await Promise.all([rescore(r.swarm).catch(() => r.swarm), r.baseline ? rescore(r.baseline).catch(() => r.baseline) : null]);
        setRun((x) => (x?.saved?.code === d.code ? { ...x, swarm, baseline } : x));
      }
    } catch (err) {
      setNotice(`Couldn't open run ${formatCode(code)}: ${err?.message || "unknown error"}`);
    }
  }

  async function toggleFeatured(featured) {
    const code = run?.saved?.code;
    if (!code) return;
    // Optimistic: tick the box now, undo it if the server refuses.
    setRun((x) => ({ ...x, saved: { ...x.saved, featured, featuring: true } }));
    try {
      await featureRun(code, featured);
      setRun((x) => ({ ...x, saved: { ...x.saved, featuring: false } }));
    } catch (err) {
      if (isPasswordError(err)) lockOut();
      setRun((x) => ({ ...x, saved: { ...x.saved, featured: !featured, featuring: false } }));
      setNotice(err?.message || "Couldn't change the example-run setting.");
    }
  }

  const viewOnly = Boolean(run?.loaded) && !authed;
  const available = {
    input: true,
    run: Boolean(run && (run.running || run.swarmSnap || run.baselineSnap)),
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
    // Sample runs are saved automatically; runs on uploaded policies only when the box is ticked.
    const wantSave = Boolean(sample) || saveOwn;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRun((r) => ({
      ...(keep ? r : { swarm: null, baseline: null, swarmSnap: null, baselineSnap: null, saved: null, loaded: false }),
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
    const stopped = errors.some((e) => e?.name === "AbortError" || isPasswordError(e));
    setRun((r) => ({ ...r, running: false, error, needsSave: !stopped && (wantSave || Boolean(keep && r.saved?.code)) }));
    if (!keep) setUrlCode(null);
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
            disabled={!available[id] || (!authed && id !== "resources" && id !== "input" && !(viewOnly && VIEWABLE.has(id)))}
            onClick={() => setScreen(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="main">
        {notice && (
          <p className="error" role="alert">
            {notice}
          </p>
        )}
        {run?.saved && VIEWABLE.has(screen) && screen !== "run" && (
          <SavedBanner saved={run.saved} canEdit={authed} onRetry={() => persist(run)} onFeature={toggleFeatured} />
        )}
        {viewOnly && VIEWABLE.has(screen) && <p className="muted small">You're viewing a saved run (read-only). Enter the password on the Input tab to start new runs.</p>}
        {screen === "resources" ? (
          <Resources />
        ) : !authed && !(viewOnly && VIEWABLE.has(screen)) ? (
          <Gate
            reason={gateReason}
            onOpenRun={openSaved}
            onUnlocked={() => {
              setAuthed(true);
              setGateReason("");
            }}
          />
        ) : (
          <>
            {screen === "input" && (
              <InputScreen
                input={input}
                setInput={setInput}
                onRun={onRun}
                busy={running}
                saveOwn={saveOwn}
                setSaveOwn={setSaveOwn}
                myRuns={myRuns}
                onOpenRun={openSaved}
                onForgetRun={(code) => {
                  forget(code);
                  setMyRuns(savedHistory());
                }}
              />
            )}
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
                onRunBaseline={
                  authed && run.documents?.length ? () => execute(run.documents, { swarm: false, baseline: true, sample: run.sample, keep: true }) : null
                }
              />
            )}
          </>
        )}
      </main>
      <footer className="foot">
        Fictional sample data · Draft for human review – not an attestation · CIS Controls® © CIS, CC BY-NC-ND 4.0 — this app stores only safeguard IDs and
        its own summaries · Saved runs are viewable by anyone with their code ·{" "}
        <button type="button" className="linkish" onClick={() => setScreen("resources")}>
          Resources
        </button>
      </footer>
    </div>
  );
}
