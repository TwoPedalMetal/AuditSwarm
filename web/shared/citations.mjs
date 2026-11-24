// Wave 3: code-only citation check. Confirms every evidence_quote appears verbatim in the
// document it cites, after normalizing whitespace, case, quote/dash styles and Markdown
// emphasis. A model can't talk its way past this check: failures become not_evidenced.
// Used by the browser pipeline, scripts/check_citations.mjs (Claude Code side) and tests.

export const MIN_QUOTE_CHARS = 15; // after normalization; stops trivial "MFA" style matches

export function normalize(s) {
  return String(s ?? "")
    .normalize("NFKC")
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/[*_`]/g, "") // Markdown emphasis and code marks
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Strips wrapping quote marks and a trailing ellipsis a model may add around a quote.
function trimQuote(q) {
  return normalize(q).replace(/^["']+|["']+$/g, "").replace(/(\.\.\.|…)$/u, "").trim();
}

// Returns { ok: true } or { ok: false, reason }.
export function checkCitation(finding, docsByName) {
  const quote = trimQuote(finding.evidence_quote);
  if (finding.status === "missing" && !quote) return { ok: true };
  if (!quote) return finding.status === "not_evidenced" ? { ok: true } : { ok: false, reason: "No evidence quote given." };
  if (quote.length < MIN_QUOTE_CHARS) return { ok: false, reason: `Quote shorter than ${MIN_QUOTE_CHARS} characters.` };
  const doc = docsByName.get(finding.source_doc);
  if (!doc) return { ok: false, reason: `Cited document "${String(finding.source_doc).slice(0, 80)}" is not in the input.` };
  if (!doc.includes(quote)) return { ok: false, reason: "Quote not found verbatim in the cited document." };
  return { ok: true };
}

// documents: [{name, text}]. Returns { findings, rejected, results }.
// Findings whose citation fails and whose status is met or partial become not_evidenced;
// the original status and reason are kept in `citation` for the scorecard.
export function applyCitationCheck(findings, documents) {
  const docsByName = new Map(documents.map((d) => [d.name, normalize(d.text)]));
  let rejected = 0;
  const out = findings.map((f) => {
    const r = checkCitation(f, docsByName);
    if (r.ok) return { ...f, citation: { ok: true } };
    if (f.status === "met" || f.status === "partial") {
      rejected++;
      return { ...f, status: "not_evidenced", citation: { ok: false, reason: r.reason, original_status: f.status } };
    }
    return { ...f, citation: { ok: false, reason: r.reason, original_status: f.status } };
  });
  return { findings: out, rejected };
}
