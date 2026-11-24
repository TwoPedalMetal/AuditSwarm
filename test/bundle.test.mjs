// The browser bundle (web/dist) and the public team.json must never carry system prompts,
// skill text, the answer key or secrets; the server prompt file must never carry the answer key.
// Also checks dist/index.html against the CSP (no inline scripts, styles or handlers).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import matter from "../web/node_modules/gray-matter/index.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const DIST = path.join(WEB, "dist");
const TEAM = path.join(WEB, "src", "generated", "team.json");
const SERVER = path.join(WEB, "netlify", "lib", "generated", "team-server.json");
const KEY = path.join(ROOT, "eval", "answer-key.json");

let built = false;
let buildError = "";
before(() => {
  try {
    // Always rebuild so the check covers the current sources.
    execFileSync("npm", ["--prefix", "web", "run", "build"], { cwd: ROOT, stdio: "pipe", timeout: 300_000 });
    built = true;
  } catch (e) {
    buildError = String(e.stderr || e.message).slice(-2000);
  }
});

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
// Text in source form and as it would appear inside a JSON/JS string literal.
const forms = (s) => [s, JSON.stringify(s).slice(1, -1)];
const containsAny = (hay, needle) => forms(needle).some((f) => hay.includes(f));
const key = () => JSON.parse(fs.readFileSync(KEY, "utf8"));

// Answer-key text that must never ship. Example quotes and the injection marker are verbatim
// sample-document text, and the sample documents ship in the bundle by design (the app offers
// them as demo input), so those two are checked only where sample documents are absent.
function keyStrings() {
  const k = key();
  const out = ["planted_flaws", "detected_if", "injection_marker", k.note];
  for (const s of Object.values(k.samples)) {
    for (const c of Object.values(s.controls)) out.push(c.note);
    for (const f of s.planted_flaws || []) out.push(f.description);
  }
  return out.filter((x) => typeof x === "string" && x.length >= 12);
}
function keySampleText() {
  const out = [];
  for (const s of Object.values(key().samples)) {
    for (const c of Object.values(s.controls)) if (c.example_quote) out.push(c.example_quote);
    if (s.injection_marker) out.push(s.injection_marker);
  }
  return out;
}

// Distinctive prompt lines: the web note, the shared block and baseline headers, two long
// prose lines from each skill body, and the first prose line under each agent's
// "## Process" and "## Guardrails" headings.
const proseLines = (text) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length >= 50 && !/^[|#`>]/.test(l) && !l.startsWith("```"));
function promptMarkers() {
  const markers = [
    "You are running inside the AuditSwarm web app",
    "# AuditSwarm shared reference",
    "You are a single expert auditor (one strong chat)",
  ];
  const skillsDir = path.join(ROOT, ".claude", "skills");
  for (const s of fs.readdirSync(skillsDir)) {
    const f = path.join(skillsDir, s, "SKILL.md");
    if (fs.existsSync(f)) markers.push(...proseLines(matter(fs.readFileSync(f, "utf8")).content).slice(0, 2));
  }
  const agentsDir = path.join(ROOT, ".claude", "agents");
  for (const a of fs.readdirSync(agentsDir).filter((f) => f.endsWith(".md"))) {
    const body = matter(fs.readFileSync(path.join(agentsDir, a), "utf8")).content;
    for (const h of ["## Process", "## Guardrails"]) {
      const section = body.split(h)[1]?.split(/\n## /)[0];
      if (section) markers.push(...proseLines(section.replace(/^\s*(\d+\.|-)\s*/gm, "")).slice(0, 1));
    }
  }
  return [...new Set(markers)];
}

test("the production build succeeds", () => {
  assert.ok(built, `npm run build failed:\n${buildError}`);
});

test("no file in web/dist contains prompts, answer-key content or secrets", (t) => {
  if (!built) return t.skip("build failed");
  const files = walk(DIST).filter((f) => /\.(js|mjs|css|html|json|txt|map|svg|md)$/.test(f));
  assert.ok(files.length > 0);
  const banned = [...keyStrings(), ...promptMarkers()];
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey && apiKey.length >= 8) banned.push(apiKey);
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    for (const s of banned) assert.ok(!containsAny(text, s), `${path.relative(ROOT, f)} contains "${s.slice(0, 70)}"`);
    assert.ok(!/sk-ant-[A-Za-z0-9_-]{8,}/.test(text), `${path.relative(ROOT, f)} contains something like an Anthropic key`);
  }
  // The bundle must not include the server-only generated files at all.
  for (const f of files) assert.ok(!/team-server|answer-key/.test(path.basename(f)), `${f} is server-only`);
});

test("public team.json has no system prompts or skill text", (t) => {
  if (!fs.existsSync(TEAM)) return t.skip("team.json not generated");
  const raw = fs.readFileSync(TEAM, "utf8");
  const team = JSON.parse(raw);
  const walkObj = (o, fn) => (o && typeof o === "object" ? Object.entries(o).forEach(([k, v]) => (fn(k), walkObj(v, fn))) : null);
  walkObj(team, (k) => assert.notEqual(k, "system", "team.json has a system field"));
  for (const m of promptMarkers()) assert.ok(!containsAny(raw, m), `team.json contains prompt text "${m.slice(0, 70)}"`);
  for (const s of keyStrings()) assert.ok(!containsAny(raw, s), `team.json contains answer-key text "${s.slice(0, 70)}"`);
  // Outside the sample documents, not even example quotes or the injection marker.
  const noDocs = JSON.stringify({ ...team, samples: team.samples.map(({ documents, ...rest }) => rest) });
  for (const s of keySampleText()) assert.ok(!containsAny(noDocs, s), `team.json (outside samples) contains "${s.slice(0, 70)}"`);
  assert.deepEqual(team.samples.map((s) => s.id).slice(0, 2), ["coquina-bay-dental", "injection-test"]);
  for (const a of team.agents) for (const k of ["name", "persona", "title", "model", "color", "role", "voice", "style", "description"]) assert.ok(k in a, `${a.name}.${k}`);
});

test("team-server.json has prompts but no answer-key content", (t) => {
  if (!fs.existsSync(SERVER)) return t.skip("team-server.json not generated");
  const raw = fs.readFileSync(SERVER, "utf8");
  const server = JSON.parse(raw);
  assert.ok(server.shared.length > 1000 && server.baseline.system.length > 500);
  assert.ok(Object.values(server.agents).every((a) => a.system.includes("You are running inside the AuditSwarm web app")));
  for (const s of [...keyStrings(), ...keySampleText()]) assert.ok(!containsAny(raw, s), `team-server.json contains answer-key text "${s.slice(0, 70)}"`);
});

test("dist/index.html is CSP-clean: no inline scripts, styles or event handlers", (t) => {
  if (!built) return t.skip("build failed");
  const html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    assert.match(m[1], /\bsrc=/, "inline <script> without src");
    assert.equal(m[2].trim(), "", "script tag with inline content");
  }
  assert.ok(!/<style\b/i.test(html), "<style> block");
  assert.ok(!/\sstyle\s*=/i.test(html), "style= attribute");
  assert.ok(!/\son[a-z]+\s*=/i.test(html), "inline on*= handler");
});

// The deployed site stays anonymous (CLAUDE.md): nothing served may name the repo owner.
// The owner's handle comes from the git remote, so it isn't hard-coded here.
test("served files contain no repo-owner handle or personal identifiers", (t) => {
  if (!built) return t.skip("build failed");
  let owner = "";
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], { cwd: ROOT, encoding: "utf8" }).trim();
    owner = (url.match(/github\.com[/:]([^/]+)\//i) || url.match(/\/git\/([^/]+)\//) || [])[1] || "";
  } catch {
    /* no git remote (e.g. a source tarball): only the generic checks below run */
  }
  const files = walk(DIST).filter((f) => /\.(js|mjs|css|html|json|txt|svg|md)$/.test(f));
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    const rel = path.relative(ROOT, f);
    if (owner) assert.ok(!text.toLowerCase().includes(owner.toLowerCase()), `${rel} contains the repo owner's handle`);
    assert.ok(!/@gmail\.com|@outlook\.com|@yahoo\.com|@icloud\.com/i.test(text), `${rel} contains a personal email address`);
  }
});
