// End-to-end test of the browser app with every /api/* call mocked (no Claude API, no Netlify).
//
//   npm --prefix web run build
//   node web/scripts/e2e-mock.mjs            # starts `vite preview` on port 4173 itself
//   BASE_URL=http://localhost:4173 node web/scripts/e2e-mock.mjs   # use a server you started
//   SHOTS=/some/dir node web/scripts/e2e-mock.mjs                   # where screenshots go
//
// Needs Playwright with Chromium (a global install is fine: it is loaded via require()).
// Mocked: fake NDJSON results for all 32 controls, one fabricated quote the citation check must
// reject, one verifier downgrade, one contradiction, one HTTP 529 that must be retried, one
// assessor that fails, and baseline + score responses. The page is served with the CSP from
// netlify.toml and the test fails on any console error or CSP violation.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(here, "..");
const repo = path.resolve(webDir, "..");
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), "auditswarm-e2e");
mkdirSync(SHOTS, { recursive: true });
const PORT = 4173;
let BASE = process.env.BASE_URL || `http://localhost:${PORT}`;
const PASSWORD = "test-pass";

const fw = JSON.parse(readFileSync(path.join(repo, "framework/cis-ig1-scope.json"), "utf8"));
const CSP = readFileSync(path.join(repo, "netlify.toml"), "utf8").match(/Content-Security-Policy\s*=\s*"([^"]+)"/)[1];
const DOMAINS = fw.domains.map((d) => d.id);
const CONTROLS = fw.controls;

// ---------- assertions ----------
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

// ---------- mock API ----------
const FABRICATED = "All staff passwords are rotated every 30 days by the managed IT vendor without exception.";
const state = { assessCalls: {}, failDomain: null, claimKeysOk: true, verifyRationaleLeak: false, scoreBodies: [] };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ndjson(stage, agent, tier, data, extra = {}) {
  const usage = { input: 1200 + Math.floor(Math.random() * 800), cache_read: 3000, cache_write: 400, output: 600 + Math.floor(Math.random() * 400) };
  const lines = [
    { type: "progress", output_tokens: 120 },
    { type: "progress", output_tokens: 480 },
    { type: "result", stage, agent, model: tier === "opus" ? "claude-opus-5-5" : "claude-sonnet-5-5", tier, fast: false, usage, data, ...extra },
  ];
  return lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
}
// Long plain lines from the documents, usable as verbatim quotes.
function quoteLines(docs) {
  const out = [];
  for (const d of docs) {
    for (const raw of d.text.split("\n")) {
      const line = raw.replace(/^[\s#>*\-|0-9.]+/, "").trim();
      if (line.length >= 50 && !line.includes("|")) out.push({ doc: d.name, quote: line.slice(0, 80) });
    }
  }
  return out;
}
const PATTERN = ["met", "partial", "missing", "met", "not_evidenced", "partial"];
function assessFindings(domain, docs) {
  const lines = quoteLines(docs);
  return CONTROLS.filter((c) => c.domain === domain).map((c, i) => {
    const idx = CONTROLS.indexOf(c);
    let status = PATTERN[idx % PATTERN.length];
    if (["6.2", "11.4", "5.2"].includes(c.id)) status = "met";
    const q = lines[(idx * 3) % Math.max(1, lines.length)] || { doc: docs[0].name, quote: "" };
    const withQuote = status === "met" || status === "partial";
    const f = {
      control_id: c.id, status,
      evidence_quote: withQuote ? q.quote : "",
      source_doc: withQuote ? q.doc : "",
      rationale: `Mock rationale for ${c.id}: the policy ${withQuote ? "states" : "does not state"} this.`,
      remediation: `Write down how safeguard ${c.id} is met, who owns it and how often it is reviewed.`,
      confidence: ["high", "medium", "low"][i % 3],
    };
    if (c.id === "5.2") Object.assign(f, { evidence_quote: FABRICATED, source_doc: docs[0].name });
    return f;
  });
}

// In-memory stand-in for /api/runs/* (Netlify Blobs): GET is public, writes need the password.
const savedRuns = new Map();
const featured = new Set();
let nextRun = 0;
function handleRuns(route, req, url, body, json) {
  const action = url.pathname.split("/").pop();
  if (req.method() === "GET") {
    if (action === "featured") {
      return json(200, { runs: [...featured].map((code) => ({ code, saved_at: savedRuns.get(code).saved_at, summary: savedRuns.get(code).summary })) });
    }
    const code = (url.searchParams.get("code") || "").replace(/-/g, "").toUpperCase();
    const rec = savedRuns.get(code);
    return rec ? json(200, { code, saved_at: rec.saved_at, summary: rec.summary, featured: featured.has(code), run: rec.run }) : json(404, { error: "No saved run with that code." });
  }
  if (req.headers()["x-app-password"] !== PASSWORD) return json(401, { error: "Password required.", code: "password_required" });
  if (action === "save") {
    state.saves = (state.saves || 0) + 1;
    // A 600-character slice of any input document would mean full document text was stored.
    const stored = JSON.stringify(body.run);
    if ((state.lastDocs || []).some((d) => d.text.length > 900 && stored.includes(JSON.stringify(d.text.slice(200, 800)).slice(1, -1)))) state.docTextSaved = true;
    let code = body.code;
    if (code && savedRuns.get(code)?.token !== body.token) return json(403, { error: "Only the browser that saved this run can update it." });
    code ||= `ABCDEFGH${String(nextRun++).padStart(4, "0")}`;
    const token = savedRuns.get(code)?.token || `tok-${code}`;
    const summary = { company: body.run.sample?.label || "Uploaded policy set", fictional: Boolean(body.run.sample?.fictional), swarm_agreement: 90, baseline_agreement: body.run.baseline ? 80 : null, cost_usd: 1.25, has_baseline: Boolean(body.run.baseline) };
    savedRuns.set(code, { run: body.run, token, summary, saved_at: new Date().toISOString() });
    return json(200, { code, token, saved_at: new Date().toISOString(), summary });
  }
  if (action === "feature") {
    body.featured ? featured.add(body.code) : featured.delete(body.code);
    return json(200, { code: body.code, featured: body.featured });
  }
  return json(404, { error: "Unknown endpoint." });
}

async function handleApi(route) {
  const req = route.request();
  const url = new URL(req.url());
  const name = url.pathname.replace("/api/", "");
  const body = req.postDataJSON() || {};
  const ok = (text, ct = "application/x-ndjson") => route.fulfill({ status: 200, contentType: ct, body: text });
  const json = (status, obj) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(obj) });
  if (name.startsWith("runs/")) return handleRuns(route, req, url, body, json);
  if (req.headers()["x-app-password"] !== PASSWORD) return json(401, { error: "Password required.", code: "password_required" });
  await sleep(250 + Math.random() * 500);
  const docs = body.documents || [];
  switch (name) {
    case "auth":
      return json(200, { ok: true });
    case "scope":
      state.lastDocs = docs;
      return ok(ndjson("scope", "scoping-lead", "sonnet", {
        documents: docs.map((d, i) => ({ name: d.name, summary: `Mock summary of ${d.name}`, domains: [DOMAINS[i % DOMAINS.length], ...(i === 0 ? ["identity-access"] : [])], control_ids: [] })),
        notes: "Mock scoping notes.",
      }));
    case "assess": {
      const n = (state.assessCalls[body.domain] = (state.assessCalls[body.domain] || 0) + 1);
      if (body.domain === "endpoint-patching" && n === 1) return json(529, { error: "Overloaded", retryable: true });
      if (body.domain === state.failDomain) return json(500, { error: "Mock assessor failure." });
      await sleep(400 + Math.random() * 600);
      return ok(ndjson("assess", `${body.domain}-assessor`, "sonnet", { findings: assessFindings(body.domain, docs) }));
    }
    case "verify": {
      for (const c of body.claims || []) {
        const keys = Object.keys(c).sort().join(",");
        if (keys !== "control_id,evidence_quote,source_doc,status") state.claimKeysOk = false;
        if ("rationale" in c) state.verifyRationaleLeak = true;
      }
      const verdicts = (body.claims || []).map((c) =>
        c.control_id === "11.4"
          ? { control_id: c.control_id, verdict: "downgraded", final_status: "partial", reason: "The quote names an offsite copy but not that it is isolated or immutable." }
          : { control_id: c.control_id, verdict: "upheld", final_status: c.status, reason: "The quote supports the claim." }
      );
      return ok(ndjson("verify", "evidence-verifier", "opus", { verdicts }));
    }
    case "consistency": {
      const all = DOMAINS.flatMap((d) => assessFindings(d, docs));
      const q62 = { doc: all.find((f) => f.control_id === "6.2").source_doc, quote: all.find((f) => f.control_id === "6.2").evidence_quote };
      return ok(ndjson("consistency", "consistency-checker", "sonnet", {
        // 6.2's own evidence is quote_a, so the rule downgrades it; 6.3 is also named but its
        // evidence is a different sentence, so it must stay as the assessor/verifier left it.
        contradictions: [{ control_ids: ["6.2", "6.3"], doc_a: q62.doc, quote_a: q62.quote, doc_b: docs[1]?.name || "b.md", quote_b: "Access is removed within 30 days.", explanation: "Two documents give different offboarding deadlines.", severity: "high" }],
      }));
    }
    case "plan":
      return ok(ndjson("plan", "gap-planner", "sonnet", {
        fixes: [
          { rank: 2, title: "Write an incident contact list review date", control_ids: ["17.2"], why: "Stale contacts slow a response.", steps: ["Add a review date", "Assign an owner"], risk: "medium", effort: "low", cost_band: "under $500", timeframe: "This month", owner_role: "Office manager" },
          { rank: 1, title: "Require MFA on all admin accounts", control_ids: ["6.5", "5.4"], why: "Admin accounts are the biggest target.", steps: ["Turn on MFA for the IT vendor accounts", "Remove shared admin logins"], risk: "high", effort: "medium", cost_band: "$500–$2,500", timeframe: "Within 30 days", owner_role: "IT vendor" },
        ],
      }));
    case "report":
      return ok(ndjson("report", "report-writer", "opus", {
        executive_summary: "## Overview\n\nThe practice has **solid basics** but gaps in admin MFA.\n\n- Fix admin MFA first\n- Review contacts\n\n<script>alert('xss')</script><img src=x onerror=alert(1)> [click](javascript:alert(2))",
        report_markdown: "# Full report\n\n| Control | Note |\n|---|---|\n| 6.5 | Needs MFA |\n",
      }));
    case "baseline-job": {
      // Background function: answers 202 at once; the result appears on later status polls.
      if (!/^[0-9a-f]{32}$/.test(body.job || "")) return json(400, { error: "bad job id" });
      const findings = DOMAINS.flatMap((d) => assessFindings(d, docs)).map((f) => (f.control_id === "11.4" || f.control_id === "6.2" ? f : f.control_id === "3.1" ? { ...f, status: "met", evidence_quote: "Data is classified into three tiers and reviewed every quarter by the owner.", source_doc: docs[0].name } : f));
      const lines = ndjson("baseline", "baseline", "opus", { findings, contradictions: [] }, { effort: "medium" }).trim().split("\n");
      state.jobs ||= {};
      state.jobs[body.job] = { polls: 0, result: JSON.parse(lines[lines.length - 1]) };
      return route.fulfill({ status: 202, body: "" });
    }
    case "baseline-status": {
      const j = state.jobs?.[body.job];
      if (!j) return json(200, { state: "pending" });
      j.polls++;
      if (j.polls === 1) {
        state.sawWaiting = true;
        return json(200, { state: "waiting", note: "Rate limited by the Anthropic API. Retrying in 10 s." });
      }
      if (j.polls === 2) return json(200, { state: "running", output_tokens: 1234 });
      delete state.jobs[body.job];
      return json(200, { state: "done", result: j.result });
    }
    case "score": {
      state.scoreBodies.push(body);
      const expected = Object.fromEntries(CONTROLS.map((c, i) => [c.id, PATTERN[i % PATTERN.length]]));
      expected["5.2"] = "partial";
      expected["11.4"] = "partial";
      expected["6.2"] = "partial";
      const per_control = CONTROLS.map((c) => {
        const got = body.findings.find((f) => f.control_id === c.id)?.status || "missing";
        return { control_id: c.id, expected: expected[c.id], got, match: got === expected[c.id] };
      });
      const matched = per_control.filter((p) => p.match).length;
      const st = (id) => body.findings.find((f) => f.control_id === id)?.status;
      return json(200, {
        agreement: { matched, total: per_control.length, pct: Math.round((matched / per_control.length) * 100) },
        per_control,
        flaws: [
          { id: "fake-password-rotation", type: "unsupported_claim", description: "Password rule claimed but not written anywhere.", detected: st("5.2") !== "met" },
          { id: "backup-not-isolated", type: "overclaim", description: "Offsite backup is not isolated from the network.", detected: st("11.4") !== "met" },
          { id: "offboarding-conflict", type: "contradiction", description: "Two offboarding deadlines disagree.", detected: (body.contradictions || []).some((c) => c.control_ids.includes("6.2")) },
        ],
      });
    }
    default:
      return json(404, { error: "Unknown endpoint" });
  }
}

// ---------- page setup ----------
async function preparePage(context, label) {
  const page = await context.newPage();
  const problems = { console: [], csp: [] };
  page.on("console", (m) => {
    const t = m.text();
    // Chrome logs every non-2xx response; the 401 (wrong password), 529 (retry) and 500
    // (failing assessor) responses are deliberate.
    if (m.type() === "error" && !/Failed to load resource: the server responded with a status of (401|529|500)/.test(t)) problems.console.push(t);
    if (/Content Security Policy/i.test(t)) problems.csp.push(t);
  });
  page.on("pageerror", (e) => problems.console.push(`pageerror: ${e.message}`));
  page.on("dialog", (d) => {
    problems.console.push(`unexpected dialog: ${d.message()}`);
    d.dismiss();
  });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.route("**/api/**", handleApi);
  // Serve every page response with the production CSP from netlify.toml (vite preview adds it
  // too; this guarantees it even when BASE_URL points at a server that doesn't).
  await page.route((u) => !u.pathname.startsWith("/api/"), async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), "content-security-policy": CSP, "x-content-type-options": "nosniff" } });
  });
  page.problems = problems;
  page.label = label;
  return page;
}

async function noHorizontalScroll(page, where) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check(`[${page.label}] no horizontal scroll on ${where}`, sw <= cw, `scrollWidth ${sw}, clientWidth ${cw}`);
}

async function unlock(page) {
  await page.goto(BASE + "/");
  await page.getByRole("heading", { name: "Enter the app password" }).waitFor();
  check(`[${page.label}] password gate shown first`, true);
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Unlock" }).click();
  await page.getByText("That password didn't work").waitFor();
  check(`[${page.label}] wrong password rejected`, true);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Unlock" }).click();
  await page.getByRole("heading", { name: "Choose the policies to audit" }).waitFor();
  check(`[${page.label}] correct password unlocks input`, true);
}

async function waitForRunEnd(page) {
  await page.getByRole("button", { name: "View scorecard" }).waitFor({ timeout: 90_000 });
}

async function finalChecks(page) {
  const csp = await page.evaluate(() => window.__csp);
  check(`[${page.label}] no CSP violations`, csp.length === 0 && page.problems.csp.length === 0, [...csp, ...page.problems.csp].join(" | "));
  check(`[${page.label}] no console errors`, page.problems.console.length === 0, page.problems.console.join(" | "));
}

// ---------- the test ----------
async function main() {
  let server = null;
  if (!process.env.BASE_URL) {
    server = spawn(path.join(webDir, "node_modules/.bin/vite"), ["preview", "--port", String(PORT), "--strictPort"], { cwd: webDir, stdio: ["ignore", "pipe", "pipe"] });
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("vite preview did not start")), 20_000);
      server.stdout.on("data", (d) => {
        const m = String(d).match(/http:\/\/localhost:(\d+)/);
        if (m) {
          BASE = `http://localhost:${m[1]}`;
          clearTimeout(t);
          resolve();
        }
      });
      server.on("exit", (code) => reject(new Error(`vite preview exited (${code})`)));
    });
  }
  const browser = await chromium.launch();
  try {
    // ----- desktop: full flow -----
    const desk = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await preparePage(desk, "desktop");
    const res = await page.request.get(BASE + "/");
    check("[desktop] preview server sends the CSP header", (res.headers()["content-security-policy"] || "") === CSP);
    await unlock(page);
    await page.screenshot({ path: path.join(SHOTS, "01-input.png"), fullPage: true });

    check("[desktop] privacy note shown", await page.getByText(/Policy text is sent to the Claude API for this run only; the documents themselves are never stored/).isVisible());
    check("[desktop] sample cards show Fictional company", (await page.locator(".sample-card .fictional").count()) >= 1);

    // Custom input: upload a file, reject a .pdf, counters update, then go back to the sample.
    await page.getByRole("button", { name: "Your own policies" }).click();
    await page.setInputFiles("#files", [
      { name: "my-policy.md", mimeType: "text/markdown", buffer: Buffer.from("# My policy\n\nAll staff use multi-factor authentication for email and the practice software.\n") },
      { name: "scan.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") },
    ]);
    await page.getByText("my-policy.md").first().waitFor();
    check("[desktop] .pdf upload rejected with a clear error", await page.getByText(/scan\.pdf: only \.md and \.txt/).isVisible());
    check("[desktop] live document counter", await page.getByText(/^1 \/ 12 documents$/).isVisible());
    await page.getByLabel("Policy text").fill("x".repeat(40_001));
    check("[desktop] per-document limit shown when over", await page.locator(".counter.over").first().isVisible());
    await page.getByLabel("Policy text").fill("");
    await page.getByRole("button", { name: "Sample company" }).click();
    await page.locator(".sample-card", { has: page.locator(".sample-head strong", { hasText: /^Coquina Bay Dental$/ }) }).click();

    await page.getByRole("button", { name: "Run swarm + baseline (compare)" }).click();
    await page.getByRole("heading", { name: "Live run" }).waitFor();
    await sleep(1200);
    check("[desktop] board shows Fictional company", await page.locator(".fictional").first().isVisible());
    await page.screenshot({ path: path.join(SHOTS, "02-run-board-live.png"), fullPage: true });
    await waitForRunEnd(page);
    await page.screenshot({ path: path.join(SHOTS, "03-run-board-done.png"), fullPage: true });
    const endpointCard = page.locator(".domain-card", { hasText: "Endpoint & patching" });
    check("[desktop] mocked 529 was retried and shown on the board", /1 retries|1 retry/.test(await endpointCard.innerText()), (await endpointCard.innerText()).replace(/\n/g, " / "));
    check("[desktop] endpoint domain finished after retry", (await endpointCard.getAttribute("class")).includes("ph-done"));
    check("[desktop] assessor 529 retried exactly once", state.assessCalls["endpoint-patching"] === 2, `calls: ${state.assessCalls["endpoint-patching"]}`);
    check("[desktop] verifier claims carry no rationale", state.claimKeysOk && !state.verifyRationaleLeak);

    // ----- scorecard -----
    await page.getByRole("button", { name: "View scorecard" }).click();
    await page.getByRole("heading", { name: "Scorecard" }).waitFor();
    check("[desktop] scorecard has 32 safeguards", (await page.locator(".tile").count()) === 32);
    const tile = (id) => page.locator(".tile", { has: page.locator(".tile-id", { hasText: new RegExp(`^${id.replace(".", "\\.")}$`) }) });
    check("[desktop] fabricated quote (5.2) rejected → not evidenced", (await tile("5.2").getAttribute("class")).includes("st-not_evidenced"));
    check("[desktop] verifier downgrade (11.4) → partial", (await tile("11.4").getAttribute("class")).includes("st-partial"));
    check("[desktop] contradiction (6.2) met → partial", (await tile("6.2").getAttribute("class")).includes("st-partial"));
    await tile("5.2").click();
    const detail = page.locator(".detail");
    check("[desktop] detail explains the citation rejection", /Citation check: Met → Not evidenced/.test(await detail.innerText()));
    await page.screenshot({ path: path.join(SHOTS, "04-scorecard.png"), fullPage: true });
    await tile("11.4").click();
    check("[desktop] detail shows the verifier downgrade + reason", /Verifier downgrade: Met → Partial/.test(await detail.innerText()) && /Downgraded/.test(await detail.innerText()));
    await tile("6.2").click();
    check("[desktop] detail shows the contradiction", /Contradiction: Met → Partial/.test(await detail.innerText()));

    // ----- report + exports -----
    await page.getByRole("button", { name: "4. Gap report" }).click();
    await page.getByRole("heading", { name: "Gap report" }).waitFor();
    check("[desktop] report shows the draft banner", await page.locator(".draft-banner", { hasText: "Draft for human review – not an attestation" }).isVisible());
    check("[desktop] report shows Fictional company", await page.locator(".fictional-notice").isVisible());
    check("[desktop] model HTML is not rendered (no script/img inside summary)", (await page.locator(".md script, .md img").count()) === 0);
    check("[desktop] model links are not clickable", (await page.locator(".md a").count()) === 0);
    check("[desktop] fixes ranked (rank 1 first)", /^1\s/.test((await page.locator(".fix h4").first().innerText()).trim()));
    await page.screenshot({ path: path.join(SHOTS, "05-report.png"), fullPage: true });
    const [mdDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export Markdown" }).click()]);
    const md = readFileSync(await mdDl.path(), "utf8");
    check("[desktop] Markdown export downloads", mdDl.suggestedFilename().endsWith(".md"), mdDl.suggestedFilename());
    check("[desktop] Markdown export banner + fictional first", md.indexOf("Draft for human review – not an attestation") < md.indexOf("## Executive summary") && md.includes("Fictional company"));
    check("[desktop] Markdown export has scorecard with 32 rows", (md.match(/^\| \d+\.\d+ \|/gm) || []).length === 32);
    const [htmlDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export print-friendly HTML" }).click()]);
    const html = readFileSync(await htmlDl.path(), "utf8");
    check("[desktop] HTML export downloads", htmlDl.suggestedFilename().endsWith(".html"), htmlDl.suggestedFilename());
    check("[desktop] HTML export escapes model text (no live <script>/<img>)", !/<script|<img/i.test(html) && html.includes("&lt;script&gt;"));
    check("[desktop] HTML export has banner, scorecard, contradictions, fixes, run summary", ["Draft for human review – not an attestation", "Fictional company", "<h2>Scorecard</h2>", "<h2>Contradictions</h2>", "<h2>Ranked fixes</h2>", "<h2>Run summary</h2>"].every((s) => html.includes(s)));
    const exportPage = await desk.newPage();
    await exportPage.setContent(html);
    await exportPage.screenshot({ path: path.join(SHOTS, "06-export-html.png"), fullPage: true });
    await exportPage.close();

    // ----- compare -----
    await page.getByRole("button", { name: "5. Compare" }).click();
    await page.getByRole("heading", { name: "Swarm vs single-call baseline" }).waitFor();
    check("[desktop] compare table has 32 rows", (await page.locator(".compare-table tbody tr").count()) === 32);
    check("[desktop] compare highlights differences", (await page.locator(".compare-table tr.diff").count()) > 0);
    const cmpText = await page.locator(".screen").innerText();
    check("[desktop] compare shows agreement % for both", (cmpText.match(/Agreement with answer key\s*\n?\s*\d+\/32 \(\d+%\)/g) || []).length === 2);
    check("[desktop] compare shows baseline would-fail citations", /Citations that would fail the check\s*\n?\s*[1-9]/.test(cmpText));
    check("[desktop] compare shows planted flaws ✓/✗", (await page.locator(".mark-yes, .mark-no").count()) > 0 && /Two offboarding deadlines disagree/.test(cmpText));
    check("[desktop] compare reports baseline effort", /medium effort/.test(cmpText));
    check("[desktop] baseline ran as a background job and showed the rate-limit wait note", state.sawWaiting === true);
    check("[desktop] swarm scored with final statuses, baseline with raw", state.scoreBodies.length === 2);
    await page.screenshot({ path: path.join(SHOTS, "07-compare.png"), fullPage: true });

    // ----- resources -----
    await page.getByRole("button", { name: "Resources" }).first().click();
    await page.getByRole("heading", { name: "Resources" }).waitFor();
    const links = await page.locator(".res-list a").evaluateAll((as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel })));
    check("[desktop] resources links open safely", links.length >= 10 && links.every((l) => l.target === "_blank" && /noopener/.test(l.rel) && /noreferrer/.test(l.rel)), `${links.length} links`);
    for (const need of ["https://www.cisecurity.org/controls/v8-1", "https://code.claude.com/docs/en/sub-agents", "https://docs.netlify.com/build/functions/configuration/", "https://github.com/fenago/Experts21"]) {
      check(`[desktop] resources links to ${need}`, links.some((l) => l.href === need));
    }
    check("[desktop] footer on every screen", await page.locator(".foot", { hasText: "this app stores only safeguard IDs and its own summaries" }).isVisible());
    await page.screenshot({ path: path.join(SHOTS, "08-resources.png"), fullPage: true });

    // ----- stop button -----
    await page.getByRole("button", { name: "1. Input" }).click();
    await page.getByRole("button", { name: "Run the swarm audit" }).click();
    await page.getByRole("button", { name: "Stop" }).click();
    await page.getByText("The run was stopped.").waitFor();
    check("[desktop] Stop aborts the run", true);
    await finalChecks(page);

    // ----- mobile 375 px + a failing assessor -----
    state.failDomain = "network-email";
    const mob = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const m = await preparePage(mob, "mobile");
    await unlock(m);
    await noHorizontalScroll(m, "input");
    const inj = m.locator(".sample-card", { hasText: "Injection" });
    if (await inj.count()) await inj.first().click();
    await m.getByRole("button", { name: "Run the swarm audit" }).click();
    await waitForRunEnd(m);
    await noHorizontalScroll(m, "run board");
    const netCard = m.locator(".domain-card", { hasText: "Network & email" });
    check("[mobile] failing assessor marks its domain failed and the run continues", (await netCard.getAttribute("class")).includes("ph-failed"));
    await m.screenshot({ path: path.join(SHOTS, "09-mobile-board.png"), fullPage: true });
    await m.getByRole("button", { name: "View scorecard" }).click();
    await noHorizontalScroll(m, "scorecard");
    await m.locator(".tile").first().click();
    await sleep(500);
    await m.screenshot({ path: path.join(SHOTS, "10-mobile-scorecard.png"), fullPage: true });
    await m.getByRole("button", { name: "4. Gap report" }).click();
    await noHorizontalScroll(m, "report");
    await m.getByRole("button", { name: "5. Compare" }).click();
    await noHorizontalScroll(m, "compare (baseline not run)");
    await m.getByRole("button", { name: "Run the baseline on the same documents" }).click();
    await m.getByRole("button", { name: "Compare with baseline" }).waitFor({ timeout: 60_000 });
    await m.getByRole("button", { name: "Compare with baseline" }).click();
    await m.getByRole("heading", { name: "Swarm vs single-call baseline" }).waitFor();
    await noHorizontalScroll(m, "compare");
    await m.screenshot({ path: path.join(SHOTS, "11-mobile-compare.png"), fullPage: true });
    await m.getByRole("button", { name: "Resources" }).first().click();
    await noHorizontalScroll(m, "resources");
    const small = await m.locator("button:visible").evaluateAll((bs) => bs.filter((b) => b.getBoundingClientRect().height < 40).map((b) => b.textContent.trim()));
    check("[mobile] all visible buttons are at least 40 px tall", small.length === 0, small.join(", "));
    await finalChecks(m);

    // ----- saved runs: auto-save, link, read-only view without the password, featured list -----
    const sv = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const s1 = await preparePage(sv, "saved");
    await unlock(s1);
    state.failDomain = null;
    await s1.getByRole("button", { name: "Run the swarm audit" }).click();
    await waitForRunEnd(s1);
    await s1.getByRole("button", { name: "View scorecard" }).click();
    await s1.locator(".saved-banner code").waitFor();
    const savedCode = await s1.locator(".saved-banner code").innerText();
    check("[saved] finished sample run is saved automatically with a code", /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(savedCode), savedCode);
    check("[saved] URL carries the run code", s1.url().includes(`?run=${savedCode}`), s1.url());
    check("[saved] document text is not sent to storage", !state.docTextSaved);
    await s1.getByLabel(/Show as an example run for/).check();
    await s1.getByRole("button", { name: "5. Compare" }).click();
    const savesBefore = state.saves;
    await s1.getByRole("button", { name: "Run the baseline on the same documents" }).click();
    await s1.getByText("Baseline: Done").waitFor({ timeout: 60_000 });
    await s1.getByRole("button", { name: "5. Compare" }).click();
    await s1.getByRole("heading", { name: "Swarm vs single-call baseline" }).waitFor({ timeout: 10_000 });
    await s1.waitForFunction(() => document.querySelector(".saved-banner code"), null, { timeout: 10_000 });
    await s1.waitForTimeout(500);
    check("[saved] adding the baseline updates the same saved run", state.saves === savesBefore + 1 && savedRuns.get(savedCode.replace(/-/g, "")).summary.has_baseline);
    await s1.getByRole("button", { name: "1. Input" }).click();
    check("[saved] input screen lists the run under Your saved runs", await s1.locator(".saved-panel .run-item code", { hasText: savedCode }).first().isVisible());
    await finalChecks(s1);

    const viewer = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const v = await preparePage(viewer, "viewer");
    await v.goto(`${BASE}/?run=${savedCode}`);
    await v.getByRole("heading", { name: "Scorecard" }).waitFor();
    check("[viewer] a run link opens the scorecard without the password", (await v.locator(".tile").count()) === 32);
    check("[viewer] read-only note shown", await v.getByText("You're viewing a saved run (read-only)").isVisible());
    check("[viewer] no feature toggle without the password", (await v.getByLabel(/Show as an example run for/).count()) === 0);
    await v.getByRole("button", { name: "5. Compare" }).click();
    check("[viewer] saved baseline comparison is viewable", await v.getByRole("heading", { name: "Swarm vs single-call baseline" }).isVisible());
    await v.getByRole("button", { name: "1. Input" }).click();
    await v.locator(".gate-saved .run-item").first().waitFor();
    check("[viewer] gate lists the featured example run", await v.locator(".gate-saved .run-item code", { hasText: savedCode }).isVisible());
    await v.getByLabel("Open a saved run").fill(savedCode.toLowerCase());
    await v.locator(".gate-saved").getByRole("button", { name: "Open" }).last().click();
    await v.getByRole("heading", { name: "Scorecard" }).waitFor();
    check("[viewer] a typed code (lower case) opens the run", true);
    await v.screenshot({ path: path.join(SHOTS, "13-saved-viewer.png"), fullPage: true });
    await finalChecks(v);

    // ----- dark mode screenshot -----
    const dark = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: "dark" });
    const d = await preparePage(dark, "dark");
    await d.goto(BASE + "/");
    await d.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await d.getByRole("button", { name: "Unlock" }).click();
    state.failDomain = null;
    await d.getByRole("button", { name: "Run the swarm audit" }).click();
    await waitForRunEnd(d);
    await d.getByRole("button", { name: "View scorecard" }).click();
    await d.locator(".tile").nth(3).click();
    await d.screenshot({ path: path.join(SHOTS, "12-dark-scorecard.png"), fullPage: true });
    await finalChecks(d);
  } finally {
    await browser.close();
    server?.kill();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots: ${SHOTS}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
