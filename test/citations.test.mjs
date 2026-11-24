// The code-only citation check (web/shared/citations.mjs): a model can't talk its way past it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkCitation, applyCitationCheck, normalize } from "../web/shared/citations.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLE = path.join(ROOT, "samples", "coquina-bay-dental", "01-information-security-policy.md");

// Use a real sample document when it exists, otherwise an inline one.
const DOC_NAME = fs.existsSync(SAMPLE) ? "01-information-security-policy.md" : "01-policy.md";
const DOC_TEXT = fs.existsSync(SAMPLE)
  ? fs.readFileSync(SAMPLE, "utf8")
  : "# Policy\n\nEvery account must have its own unique password of at least 14 characters, stored in the practice password manager, and passwords must never be shared.\n";
// A real sentence: the first prose line of 60+ characters, with Markdown list/emphasis marks off.
const REAL = DOC_TEXT.split("\n")
  .map((l) => l.replace(/^[-*>\d.\s]+/, "").trim())
  .find((l) => l.length >= 60 && !l.startsWith("#") && !l.startsWith("|"));
const docs = [{ name: DOC_NAME, text: DOC_TEXT }];
const byName = new Map(docs.map((d) => [d.name, normalize(d.text)]));
const finding = (over) => ({ control_id: "5.2", status: "met", evidence_quote: REAL, source_doc: DOC_NAME, ...over });

test("a real quote from the cited document is accepted", () => {
  assert.ok(REAL, "found a real sentence to quote");
  assert.deepEqual(checkCitation(finding(), byName), { ok: true });
});

test("a fabricated quote is rejected", () => {
  const r = checkCitation(finding({ evidence_quote: "All staff complete phishing simulations every month and results are reviewed by the board." }), byName);
  assert.equal(r.ok, false);
  assert.match(r.reason, /not found/i);
});

test("case, whitespace and curly-quote differences are forgiven", () => {
  const messy = REAL.toUpperCase().replace(/ /g, "  \n ").replace(/'/g, "’");
  assert.equal(checkCitation(finding({ evidence_quote: `“${messy}”` }), byName).ok, true);
});

test("a quote attributed to the wrong document is rejected", () => {
  const r = checkCitation(finding({ source_doc: "99-not-provided.md" }), byName);
  assert.equal(r.ok, false);
  assert.match(r.reason, /not in the input/);
});

test("a too-short quote is rejected", () => {
  const short = REAL.slice(0, 8);
  const r = checkCitation(finding({ evidence_quote: short }), byName);
  assert.equal(r.ok, false);
  assert.match(r.reason, /shorter/);
});

test("met with a failed quote becomes not_evidenced and counts as rejected", () => {
  const { findings, rejected } = applyCitationCheck(
    [finding({ evidence_quote: "The practice encrypts every backup with AES-256 and tests restores weekly." }), finding({ control_id: "5.3" })],
    docs
  );
  assert.equal(rejected, 1);
  assert.equal(findings[0].status, "not_evidenced");
  assert.equal(findings[0].citation.ok, false);
  assert.equal(findings[0].citation.original_status, "met");
  assert.equal(findings[1].status, "met");
});

test("missing with an empty quote passes", () => {
  const { findings, rejected } = applyCitationCheck([finding({ status: "missing", evidence_quote: "", source_doc: "" })], docs);
  assert.equal(rejected, 0);
  assert.equal(findings[0].status, "missing");
  assert.equal(findings[0].citation.ok, true);
});
