// Every sample company has an answer key whose evidence really exists in its documents, so
// editing a sample can't silently break scoring. Reads eval/ directly (scripts may; agents may not).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyCitationCheck } from "../web/shared/citations.mjs";
import { cleanDocuments } from "../web/shared/limits.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const key = JSON.parse(fs.readFileSync(path.join(ROOT, "eval", "answer-key.json"), "utf8"));
const ids = JSON.parse(fs.readFileSync(path.join(ROOT, "framework", "cis-ig1-scope.json"), "utf8")).controls.map((c) => c.id);
const samples = fs.readdirSync(path.join(ROOT, "samples"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

for (const id of samples) {
  test(`sample ${id}: documents fit the limits and the answer key matches them`, () => {
    const dir = path.join(ROOT, "samples", id);
    const docs = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort().map((name) => ({ name, text: fs.readFileSync(path.join(dir, name), "utf8") }));
    assert.ok(!cleanDocuments(docs).error, cleanDocuments(docs).error);
    const s = key.samples[id];
    assert.ok(s, `no answer key for ${id}`);
    assert.deepEqual(Object.keys(s.controls).sort(), [...ids].sort());
    const names = new Set(docs.map((d) => d.name));
    const met = Object.entries(s.controls).filter(([, v]) => v.status === "met").map(([control_id, v]) => ({ control_id, status: "met", evidence_quote: v.example_quote, source_doc: v.source_doc }));
    for (const m of met) assert.ok(names.has(m.source_doc), `${m.control_id}: ${m.source_doc} missing`);
    const r = applyCitationCheck(met, docs);
    assert.equal(r.rejected, 0, `met example quotes not found verbatim: ${r.findings.filter((f) => !f.citation.ok).map((f) => f.control_id).join(", ")}`);
    const readme = fs.readFileSync(path.join(dir, "README.md"), "utf8");
    assert.match(readme, /fictional/i, "README must say the company is fictional");
    for (const f of s.planted_flaws) assert.ok(!readme.includes(f.description), `README leaks flaw ${f.id}`);
  });
}
