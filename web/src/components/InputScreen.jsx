import { useRef, useState } from "react";
import { LIMITS, cleanDocuments } from "../../shared/limits.mjs";
import { SAMPLES, sampleName } from "../team.js";
import { FictionalBadge } from "./ui.jsx";
import { fmtInt } from "../format.js";
import { RunList, FeaturedRuns, OpenByCode } from "./SavedRuns.jsx";

let nextId = 1;
const extOk = (name) => LIMITS.ALLOWED_EXTENSIONS.includes(name.slice(name.lastIndexOf(".")).toLowerCase());

// input = { mode: "sample" | "custom", sampleId, docs: [{id, name, text}] }
export default function InputScreen({ input, setInput, onRun, busy, saveOwn, setSaveOwn, myRuns = [], onOpenRun, onForgetRun }) {
  const [pasteName, setPasteName] = useState("pasted-policy.md");
  const [pasteText, setPasteText] = useState("");
  const [fileErrors, setFileErrors] = useState([]);
  const fileRef = useRef(null);
  const sample = SAMPLES.find((s) => s.id === input.sampleId);
  const docs = input.mode === "sample" ? sample?.documents || [] : input.docs;
  const total = docs.reduce((n, d) => n + d.text.length, 0);
  const check = docs.length ? cleanDocuments(docs.map(({ name, text }) => ({ name, text }))) : { error: "Add at least one policy document." };
  const canRun = !busy && !check.error;

  const setDocs = (fn) => setInput((i) => ({ ...i, docs: fn(i.docs) }));

  function addPasted() {
    const name = pasteName.trim() || "pasted-policy.md";
    if (!pasteText.trim()) return;
    const finalName = extOk(name) ? name : `${name}.md`;
    setDocs((d) => [...d, { id: nextId++, name: finalName, text: pasteText }]);
    setPasteText("");
    setPasteName(`pasted-policy-${input.docs.length + 2}.md`);
  }

  async function addFiles(fileList) {
    const errors = [];
    const added = [];
    for (const file of Array.from(fileList || [])) {
      if (!extOk(file.name)) {
        errors.push(`${file.name}: only ${LIMITS.ALLOWED_EXTENSIONS.join(" and ")} files are accepted.`);
        continue;
      }
      // Size check before reading, so a huge file is never loaded into memory (4 bytes per char worst case).
      if (file.size > LIMITS.MAX_DOC_CHARS * 4) {
        errors.push(`${file.name}: too large (limit ${fmtInt(LIMITS.MAX_DOC_CHARS)} characters).`);
        continue;
      }
      try {
        const text = await file.text(); // read locally; nothing is uploaded until you click Run
        added.push({ id: nextId++, name: file.name, text });
      } catch {
        errors.push(`${file.name}: couldn't be read.`);
      }
    }
    setFileErrors(errors);
    if (added.length) setDocs((d) => [...d, ...added]);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <section className="screen" aria-labelledby="input-title">
      <h2 id="input-title">Choose the policies to audit</h2>
      <div className="seg" role="group" aria-label="Input source">
        <button type="button" className={`btn seg-btn ${input.mode === "sample" ? "on" : ""}`} aria-pressed={input.mode === "sample"} onClick={() => setInput((i) => ({ ...i, mode: "sample" }))}>
          Sample company
        </button>
        <button type="button" className={`btn seg-btn ${input.mode === "custom" ? "on" : ""}`} aria-pressed={input.mode === "custom"} onClick={() => setInput((i) => ({ ...i, mode: "custom" }))}>
          Your own policies
        </button>
      </div>

      {input.mode === "sample" ? (
        <div className="cards samples">
          {SAMPLES.map((s) => (
            <button
              type="button"
              key={s.id}
              className={`sample-card panel ${input.sampleId === s.id ? "selected" : ""}`}
              aria-pressed={input.sampleId === s.id}
              onClick={() => setInput((i) => ({ ...i, sampleId: s.id }))}
            >
              <span className="sample-head">
                <strong>{sampleName(s)}</strong>
                {s.fictional && <FictionalBadge />}
              </span>
              <span className="muted sample-desc">{s.description}</span>
              <span className="doc-list">
                {s.documents.map((d) => (
                  <span key={d.name} className="doc-chip">
                    {d.name}
                  </span>
                ))}
              </span>
            </button>
          ))}
          {!SAMPLES.length && <p className="muted">No sample companies were built into this deployment.</p>}
        </div>
      ) : (
        <div className="custom panel">
          <p className="muted">
            Up to {LIMITS.MAX_DOCS} documents, {fmtInt(LIMITS.MAX_DOC_CHARS)} characters each, {fmtInt(LIMITS.MAX_TOTAL_CHARS)} characters in total.
            Files: {LIMITS.ALLOWED_EXTENSIONS.join(", ")}.
          </p>
          <div className="field">
            <label htmlFor="files">Upload files</label>
            <input id="files" ref={fileRef} type="file" multiple accept=".md,.txt,text/markdown,text/plain" onChange={(e) => addFiles(e.target.files)} />
          </div>
          {fileErrors.map((e) => (
            <p key={e} className="error">
              {e}
            </p>
          ))}
          <div className="field">
            <label htmlFor="paste-name">Or paste a document — name</label>
            <input id="paste-name" type="text" value={pasteName} maxLength={LIMITS.MAX_NAME_CHARS} onChange={(e) => setPasteName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="paste-text">Policy text</label>
            <textarea id="paste-text" rows={8} value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="Paste a policy here…" />
            <span className={`counter ${pasteText.length > LIMITS.MAX_DOC_CHARS ? "over" : ""}`} aria-live="polite">
              {fmtInt(pasteText.length)} / {fmtInt(LIMITS.MAX_DOC_CHARS)} characters
            </span>
          </div>
          <button type="button" className="btn" onClick={addPasted} disabled={!pasteText.trim()}>
            Add document
          </button>
          {input.docs.length > 0 && (
            <ul className="doc-rows">
              {input.docs.map((d) => (
                <li key={d.id}>
                  <span className="doc-name">{d.name}</span>
                  <span className={`counter ${d.text.length > LIMITS.MAX_DOC_CHARS ? "over" : ""}`}>{fmtInt(d.text.length)} chars</span>
                  <button type="button" className="btn small" onClick={() => setDocs((list) => list.filter((x) => x.id !== d.id))} aria-label={`Remove ${d.name}`}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="run-bar panel">
        <p className="counter-line" aria-live="polite">
          <span className={docs.length > LIMITS.MAX_DOCS ? "over" : ""}>
            {docs.length} / {LIMITS.MAX_DOCS} documents
          </span>
          {" · "}
          <span className={total > LIMITS.MAX_TOTAL_CHARS ? "over" : ""}>
            {fmtInt(total)} / {fmtInt(LIMITS.MAX_TOTAL_CHARS)} characters
          </span>
        </p>
        {check.error && docs.length > 0 && (
          <p className="error" role="alert">
            {check.error}
          </p>
        )}
        <p className="note">
          Policy text is sent to the Claude API for this run only; the documents themselves are never stored. Results (statuses, short evidence quotes,
          the report) are saved for later review: always for sample companies, and for your own policies only if you tick the box below. Anyone
          with a run's code can view it.
        </p>
        {input.mode !== "sample" && (
          <label className="save-own">
            <input type="checkbox" checked={saveOwn} onChange={(e) => setSaveOwn(e.target.checked)} /> Save this run's results so I can review them later
            (stored unencrypted; don't use for real company policies)
          </label>
        )}
        <div className="row wrap">
          <button type="button" className="btn primary" disabled={!canRun} onClick={() => onRun(check.documents, false)}>
            Run the swarm audit
          </button>
          <button type="button" className="btn" disabled={!canRun} onClick={() => onRun(check.documents, true)}>
            Run swarm + baseline (compare)
          </button>
        </div>
      </div>
      <div className="panel saved-panel">
        <h3>Your saved runs</h3>
        <RunList
          items={myRuns}
          onOpen={onOpenRun}
          onForget={onForgetRun}
          empty="Runs you finish in this browser are listed here. Reopening one shows its results again without new API calls."
        />
        <OpenByCode onOpen={onOpenRun} />
      </div>
      <FeaturedRuns onOpen={onOpenRun} />
    </section>
  );
}
