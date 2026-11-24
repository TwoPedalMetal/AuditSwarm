// Small display helpers shared by the screens and the exports.

export const STATUS_LABEL = { met: "Met", partial: "Partial", not_evidenced: "Not evidenced", missing: "Missing" };
export const STATUS_ORDER = ["met", "partial", "not_evidenced", "missing"];
export const BANNER = "Draft for human review – not an attestation";
export const FICTIONAL = "Fictional company";

export function fmtMs(ms) {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}
export function fmtInt(n) {
  return Math.round(n || 0).toLocaleString("en-US");
}
export function fmtUsd(n) {
  const v = n || 0;
  return v < 0.01 && v > 0 ? "< $0.01" : `$${v.toFixed(2)}`;
}
export function verdictLabel(v) {
  if (!v) return "—";
  return { upheld: "Upheld", downgraded: "Downgraded", not_verified: "Not verified", not_needed: "Not sent to the verifier" }[v.verdict] || v.verdict;
}
export const STEP_LABEL = { citation: "Citation check", verifier: "Verifier downgrade", contradiction: "Contradiction" };
