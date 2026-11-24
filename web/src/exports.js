// Markdown and print-friendly HTML exports of a swarm run.
// The HTML is built from structured data with every string escaped; the only model-written
// prose (executive summary) goes through a tiny Markdown converter that escapes first and
// only ever emits a fixed set of tags (no links, no raw HTML, no attributes).
import { STATUS_LABEL, BANNER, FICTIONAL, fmtMs, fmtInt, fmtUsd, verdictLabel, STEP_LABEL } from "./format.js";

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function inline(s) {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

// Minimal, safe Markdown → HTML: headings, bullet/numbered lists, tables, paragraphs, bold.
export function markdownToHtml(md) {
  const lines = String(md ?? "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flush();
    } else if (h) {
      flush();
      const level = Math.min(6, h[1].length + 1); // the export's own h1 is the title
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
    } else if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      flush();
      const ordered = /^\s*\d/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ""))}</li>`);
        i++;
      }
      i--;
      out.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`);
    } else if (line.trim().startsWith("|") && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] || "")) {
      flush();
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      i--;
      out.push(
        `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      );
    } else {
      para.push(line.trim());
    }
  }
  flush();
  return out.join("\n");
}

// Markdown table cell: no pipes or newlines can break the table.
const mdCell = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim() || "—";

function labels(team) {
  const domain = Object.fromEntries(team.framework.domains.map((d) => [d.id, d.label]));
  return { domain: (id) => domain[id] || id };
}

function summaryRows(summary) {
  const rows = [
    ["Duration", fmtMs(summary.duration_ms)],
    ["Calls (incl. retries)", `${summary.calls} (${summary.retries} ${summary.retries === 1 ? "retry" : "retries"})`],
    ["Tokens in / cache read / cache write / out", `${fmtInt(summary.tokens_total.input)} / ${fmtInt(summary.tokens_total.cache_read)} / ${fmtInt(summary.tokens_total.cache_write)} / ${fmtInt(summary.tokens_total.output)}`],
    ["Estimated cost", fmtUsd(summary.cost_usd)],
    ["Citations rejected", String(summary.rejected_citations ?? 0)],
    ["Verifier downgrades", String(summary.downgrades ?? 0)],
    ["Contradictions applied", String(summary.contradictions_applied ?? 0)],
  ];
  for (const [stage, u] of Object.entries(summary.tokens_by_stage)) {
    rows.push([`Tokens: ${stage}`, `${fmtInt(u.input)} / ${fmtInt(u.cache_read)} / ${fmtInt(u.cache_write)} / ${fmtInt(u.output)}`]);
  }
  return rows;
}

function changeText(f) {
  return f.changes.map((c) => `${STEP_LABEL[c.step]}: ${STATUS_LABEL[c.from]} → ${STATUS_LABEL[c.to]}`).join("; ");
}

export function buildMarkdown(result, team) {
  const L = labels(team);
  const fictional = result.sample?.fictional;
  const out = [];
  out.push(`# AuditSwarm gap report${result.sample ? `: ${result.sample.label}` : ""}`, "");
  out.push(`> **${BANNER}**${fictional ? `  \n> **${FICTIONAL}** – sample data, not a real business.` : ""}`, "");
  out.push(`Framework: ${team.framework.name}. Documents: ${result.documents.join(", ")}.`, "");
  out.push("## Executive summary", "", result.report.executive_summary || "_No summary._", "");
  out.push("## Scorecard", "", "Built by code from final statuses; no model can change a status in this table.", "");
  const c = result.stats;
  out.push(`Met ${c.met} · Partial ${c.partial} · Not evidenced ${c.not_evidenced} · Missing ${c.missing}`, "");
  out.push("| Control | Domain | Status | Source | Evidence quote | Verifier verdict |", "|---|---|---|---|---|---|");
  for (const f of result.findings) {
    const status = STATUS_LABEL[f.status] + (f.changes.length ? ` (was ${STATUS_LABEL[f.assessor_status]}: ${changeText(f)})` : "");
    out.push(`| ${mdCell(f.control_id)} | ${mdCell(L.domain(f.domain))} | ${mdCell(status)} | ${mdCell(f.source_doc)} | ${mdCell(f.evidence_quote)} | ${mdCell(verdictLabel(f.verification))} |`);
  }
  out.push("", "## Contradictions", "");
  if (!result.contradictions.length) out.push("None found.");
  for (const k of result.contradictions) {
    out.push(`- **${k.severity}** (${k.control_ids.join(", ") || "no control"}): ${k.explanation}`);
    out.push(`  - ${k.doc_a}: "${k.quote_a}"`, `  - ${k.doc_b}: "${k.quote_b}"`);
  }
  out.push("", "## Ranked fixes", "");
  if (!result.fixes.length) out.push("No fixes were produced.");
  for (const f of result.fixes) {
    out.push(`### ${f.rank}. ${f.title}`, "");
    out.push(`- Controls: ${f.control_ids.join(", ") || "—"}`, `- Risk: ${f.risk} · Effort: ${f.effort} · Cost: ${f.cost_band || "—"} · Timeframe: ${f.timeframe || "—"} · Owner: ${f.owner_role || "—"}`);
    if (f.why) out.push(`- Why: ${f.why}`);
    if (f.steps.length) {
      out.push("- Steps:");
      f.steps.forEach((s, i) => out.push(`  ${i + 1}. ${s}`));
    }
    out.push("");
  }
  out.push("## Run summary", "", "| Measure | Value |", "|---|---|");
  for (const [k, v] of summaryRows(result.summary)) out.push(`| ${mdCell(k)} | ${mdCell(v)} |`);
  if (result.score && !result.score.error) out.push(`| Agreement with answer key | ${result.score.agreement.matched}/${result.score.agreement.total} (${result.score.agreement.pct}%) |`);
  if (result.notes?.length) out.push("", ...result.notes.map((n) => `- ${n}`));
  out.push("", `---`, "", `${BANNER}. CIS Controls® © Center for Internet Security, CC BY-NC-ND 4.0. This report contains only safeguard IDs and AuditSwarm's own summaries.`, "");
  return out.join("\n");
}

const PRINT_CSS = `
body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1a1d21;max-width:960px;margin:24px auto;padding:0 16px}
h1{font-size:22px}h2{font-size:18px;margin-top:28px;border-bottom:1px solid #ccd;padding-bottom:4px}h3{font-size:15px}
.banner{border:2px solid #8a5a00;background:#fff6e0;padding:8px 12px;border-radius:6px;font-weight:700}
.fict{display:inline-block;margin-top:6px;border:1px solid #5b3fa0;color:#5b3fa0;border-radius:999px;padding:1px 10px;font-size:12px}
table{border-collapse:collapse;width:100%;margin:8px 0;font-size:12.5px}th,td{border:1px solid #ccd;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#f0f2f5}.s-met{color:#14612e;font-weight:700}.s-partial{color:#8a5a00;font-weight:700}.s-not_evidenced{color:#5b3fa0;font-weight:700}.s-missing{color:#a3201b;font-weight:700}
.fix{border:1px solid #ccd;border-radius:6px;padding:8px 12px;margin:8px 0;break-inside:avoid}.muted{color:#5a6270}
@media print{body{margin:0}a{color:inherit}h2{break-after:avoid}tr{break-inside:avoid}}`;

export function buildHtml(result, team) {
  const L = labels(team);
  const e = escapeHtml;
  const fictional = result.sample?.fictional;
  const title = `AuditSwarm gap report${result.sample ? `: ${result.sample.label}` : ""}`;
  const rows = result.findings
    .map((f) => {
      const was = f.changes.length ? `<div class="muted">was ${e(STATUS_LABEL[f.assessor_status])}: ${e(changeText(f))}</div>` : "";
      return `<tr><td>${e(f.control_id)}</td><td>${e(L.domain(f.domain))}</td><td><span class="s-${e(f.status)}">${e(STATUS_LABEL[f.status])}</span>${was}</td><td>${e(f.source_doc || "—")}</td><td>${e(f.evidence_quote || "—")}</td><td>${e(verdictLabel(f.verification))}${f.verification?.reason ? `<div class="muted">${e(f.verification.reason)}</div>` : ""}</td></tr>`;
    })
    .join("\n");
  const contradictions = result.contradictions.length
    ? `<ul>${result.contradictions
        .map((k) => `<li><strong>${e(k.severity)}</strong> (${e(k.control_ids.join(", ") || "no control")}): ${e(k.explanation)}<ul><li>${e(k.doc_a)}: “${e(k.quote_a)}”</li><li>${e(k.doc_b)}: “${e(k.quote_b)}”</li></ul></li>`)
        .join("")}</ul>`
    : "<p>None found.</p>";
  const fixes = result.fixes.length
    ? result.fixes
        .map(
          (f) => `<div class="fix"><h3>${e(f.rank)}. ${e(f.title)}</h3><p><strong>Controls:</strong> ${e(f.control_ids.join(", ") || "—")} · <strong>Risk:</strong> ${e(f.risk)} · <strong>Effort:</strong> ${e(f.effort)} · <strong>Cost:</strong> ${e(f.cost_band || "—")} · <strong>Timeframe:</strong> ${e(f.timeframe || "—")} · <strong>Owner:</strong> ${e(f.owner_role || "—")}</p>${f.why ? `<p>${e(f.why)}</p>` : ""}${f.steps.length ? `<ol>${f.steps.map((s) => `<li>${e(s)}</li>`).join("")}</ol>` : ""}</div>`
        )
        .join("\n")
    : "<p>No fixes were produced.</p>";
  const summary = summaryRows(result.summary).map(([k, v]) => `<tr><th>${e(k)}</th><td>${e(v)}</td></tr>`).join("");
  const agreement = result.score && !result.score.error ? `<tr><th>Agreement with answer key</th><td>${e(`${result.score.agreement.matched}/${result.score.agreement.total} (${result.score.agreement.pct}%)`)}</td></tr>` : "";
  const c = result.stats;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${e(title)}</title><style>${PRINT_CSS}</style></head><body>
<div class="banner">${e(BANNER)}</div>${fictional ? `<span class="fict">${e(FICTIONAL)}</span>` : ""}
<h1>${e(title)}</h1>
<p class="muted">Framework: ${e(team.framework.name)}. Documents: ${e(result.documents.join(", "))}.</p>
<h2>Executive summary</h2>
${markdownToHtml(result.report.executive_summary || "_No summary._")}
<h2>Scorecard</h2>
<p class="muted">Built by code from final statuses. Met ${e(c.met)} · Partial ${e(c.partial)} · Not evidenced ${e(c.not_evidenced)} · Missing ${e(c.missing)}</p>
<table><thead><tr><th>Control</th><th>Domain</th><th>Status</th><th>Source</th><th>Evidence quote</th><th>Verifier verdict</th></tr></thead><tbody>
${rows}
</tbody></table>
<h2>Contradictions</h2>
${contradictions}
<h2>Ranked fixes</h2>
${fixes}
<h2>Run summary</h2>
<table><tbody>${summary}${agreement}</tbody></table>
${result.notes?.length ? `<ul>${result.notes.map((n) => `<li>${e(n)}</li>`).join("")}</ul>` : ""}
<p class="muted">${e(BANNER)}. CIS Controls® © Center for Internet Security, CC BY-NC-ND 4.0. This report contains only safeguard IDs and AuditSwarm's own summaries.</p>
</body></html>
`;
}

export function downloadFile(filename, text, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportName(result, ext) {
  const base = (result.sample?.id || "policy-set").replace(/[^\w-]+/g, "-");
  return `auditswarm-${base}-${new Date().toISOString().slice(0, 10)}.${ext}`;
}
