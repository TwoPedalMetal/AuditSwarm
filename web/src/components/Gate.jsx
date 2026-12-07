import { useState } from "react";
import { postJson, setPassword, ApiError } from "../api.js";
import { FeaturedRuns, OpenByCode } from "./SavedRuns.jsx";

export default function Gate({ onUnlocked, reason, onOpenRun }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    try {
      await postJson("/api/auth", {}, { password: value });
      setPassword(value);
      onUnlocked();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.code === "password_required")) setError("That password didn't work. Check it and try again.");
      else setError(err.message || "Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gate panel" aria-labelledby="gate-title">
      <h2 id="gate-title">Enter the app password</h2>
      <p>
        This app is password-protected because every run calls the paid Claude API. The password is kept in this
        browser tab only and is forgotten when you close it.
      </p>
      {reason && <p className="error">{reason}</p>}
      <form onSubmit={submit} className="gate-form">
        <label htmlFor="pw">Password</label>
        <div className="row">
          <input id="pw" type="password" autoComplete="current-password" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          <button type="submit" className="btn primary" disabled={!value || busy}>
            {busy ? "Checking…" : "Unlock"}
          </button>
        </div>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {onOpenRun && (
        <div className="gate-saved">
          <FeaturedRuns onOpen={onOpenRun} intro="Finished runs you can review without the password. Opening one makes no API calls." />
          <OpenByCode onOpen={onOpenRun} />
        </div>
      )}
    </section>
  );
}
