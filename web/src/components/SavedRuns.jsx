import { useEffect, useState } from "react";
import { formatCode, normalizeCode, runLink, loadFeatured } from "../savedRuns.js";
import { FictionalBadge } from "./ui.jsx";

const fmtDate = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};
const pct = (v) => (typeof v === "number" ? `${Math.round(v)}%` : null);

// One line per saved run: company, date, agreement with the answer key, cost.
export function RunList({ items, onOpen, onForget, empty }) {
  if (!items.length) return empty ? <p className="muted small">{empty}</p> : null;
  return (
    <ul className="run-list">
      {items.map((r) => {
        const s = r.summary || {};
        const facts = [
          fmtDate(r.saved_at || r.created_at),
          pct(s.swarm_agreement) && `swarm ${pct(s.swarm_agreement)}`,
          pct(s.baseline_agreement) && `baseline ${pct(s.baseline_agreement)}`,
          typeof s.cost_usd === "number" && `$${s.cost_usd.toFixed(2)}`,
        ].filter(Boolean);
        return (
          <li key={r.code} className="run-item">
            <button type="button" className="btn small" onClick={() => onOpen(r.code)}>
              Open
            </button>
            <span className="run-item-text">
              <strong>{s.company || "Saved run"}</strong> {s.fictional && <FictionalBadge />} <code>{formatCode(r.code)}</code>
              <span className="muted small"> · {facts.join(" · ")}</span>
            </span>
            {onForget && (
              <button type="button" className="linkish small" onClick={() => onForget(r.code)} title="Remove from this browser's list (the run stays saved)">
                remove
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// Example runs the owner marked for reviewers. Public: viewing a saved run calls no API.
export function FeaturedRuns({ onOpen, title = "Example runs", intro }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    loadFeatured()
      .then((d) => live && setItems(Array.isArray(d.runs) ? d.runs : []))
      .catch(() => live && setError("Example runs couldn't be loaded."));
    return () => {
      live = false;
    };
  }, []);
  if (error) return <p className="muted small">{error}</p>;
  if (!items || !items.length) return null;
  return (
    <div className="panel saved-panel">
      <h3>{title}</h3>
      {intro && <p className="muted small">{intro}</p>}
      <RunList items={items} onOpen={onOpen} />
    </div>
  );
}

export function OpenByCode({ onOpen }) {
  const [value, setValue] = useState("");
  const code = normalizeCode(value);
  return (
    <form
      className="row wrap open-code"
      onSubmit={(e) => {
        e.preventDefault();
        if (code) onOpen(code);
      }}
    >
      <label htmlFor="run-code" className="small">
        Open a saved run
      </label>
      <input id="run-code" placeholder="XXXX-XXXX-XXXX" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" spellCheck="false" />
      <button type="submit" className="btn small" disabled={!code}>
        Open
      </button>
    </form>
  );
}

// Shown above results: the run's code, a shareable link, and (with the password) the
// "feature for reviewers" toggle and a retry when saving failed.
export function SavedBanner({ saved, canEdit, onRetry, onFeature }) {
  const [copied, setCopied] = useState(false);
  if (!saved) return null;
  if (saved.status === "saving") return <p className="saved-banner muted small">Saving this run…</p>;
  if (saved.status === "error") {
    return (
      <p className="saved-banner warn small">
        This run wasn't saved: {saved.error}{" "}
        {canEdit && (
          <button type="button" className="linkish" onClick={onRetry}>
            Try again
          </button>
        )}
      </p>
    );
  }
  if (!saved.code) return null;
  const link = runLink(saved.code);
  return (
    <div className="saved-banner small">
      <span>
        Saved run <code>{formatCode(saved.code)}</code>. Reopening it later costs nothing.
      </span>
      <button
        type="button"
        className="linkish"
        onClick={() => {
          navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false));
        }}
      >
        {copied ? "Link copied" : "Copy link"}
      </button>
      {canEdit && (
        <label className="feature-toggle">
          <input type="checkbox" checked={Boolean(saved.featured)} disabled={Boolean(saved.featuring)} onChange={(e) => onFeature(e.target.checked)} /> Show as an example run for
          reviewers
        </label>
      )}
    </div>
  );
}
