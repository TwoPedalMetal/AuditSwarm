#!/usr/bin/env node
// Wave 3 of a Claude Code audit run: code-only citation check.
//
//   node scripts/check_citations.mjs <run-dir> <documents-dir>
//
// Reads <run-dir>/findings/*.json (each { findings: [...] }), loads every .md/.txt file in
// <documents-dir> (not README.md, not subfolders), and runs the same applyCitationCheck the
// web app uses. Any met/partial finding whose quote is not verbatim in its cited document
// becomes not_evidenced. Writes <run-dir>/checked-findings.json and prints counts.
// Exit codes: 0 = check ran (rejections are a normal outcome), 1 = a findings file could not
// be parsed, 2 = bad arguments or missing folders. No dependencies.

import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, basename, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { applyCitationCheck } from "../web/shared/citations.mjs";

const MAX_DOC_BYTES = 2 * 1024 * 1024; // local tool, but don't slurp something huge by mistake

function fail(msg, code) {
  console.error(`check_citations: ${msg}`);
  process.exit(code);
}

function isDir(p) {
  try { return statSync(p).isDirectory(); } catch { return false; }
}

export function loadDocuments(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .filter((e) => [".md", ".txt"].includes(extname(e.name).toLowerCase()))
    .filter((e) => e.name.toLowerCase() !== "readme.md")
    .filter((e) => statSync(join(dir, e.name)).size <= MAX_DOC_BYTES)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => ({ name: e.name, text: readFileSync(join(dir, e.name), "utf8") }));
}

export function loadFindings(findingsDir) {
  const findings = [];
  const errors = [];
  const files = readdirSync(findingsDir).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    const domain = basename(file, ".json");
    try {
      const data = JSON.parse(readFileSync(join(findingsDir, file), "utf8"));
      const list = Array.isArray(data?.findings) ? data.findings : [];
      for (const f of list) findings.push({ ...f, domain: f.domain ?? domain });
    } catch (e) {
      errors.push(`${file}: ${e.message}`);
    }
  }
  return { findings, errors, files };
}

function main(argv) {
  const [runDir, docsDir] = argv;
  if (!runDir || !docsDir) fail("usage: node scripts/check_citations.mjs <run-dir> <documents-dir>", 2);
  const findingsDir = join(runDir, "findings");
  if (!isDir(findingsDir)) fail(`no findings folder at ${findingsDir}`, 2);
  if (!isDir(docsDir)) fail(`documents folder not found: ${docsDir}`, 2);

  const documents = loadDocuments(docsDir);
  const { findings, errors, files } = loadFindings(findingsDir);
  const { findings: checked, rejected } = applyCitationCheck(findings, documents);

  const out = {
    checked_at: new Date().toISOString(),
    documents: documents.map((d) => d.name),
    findings_files: files,
    total: checked.length,
    rejected,
    findings: checked,
  };
  const outPath = join(runDir, "checked-findings.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");

  console.log(`Documents: ${documents.length}  Findings files: ${files.length}`);
  console.log(`Findings checked: ${checked.length}  Citations rejected (met/partial → not_evidenced): ${rejected}`);
  for (const f of checked) {
    if (f.citation && !f.citation.ok && (f.citation.original_status === "met" || f.citation.original_status === "partial")) {
      console.log(`  REJECTED ${f.control_id} (${f.domain}): ${f.citation.reason}`);
    }
  }
  console.log(`Wrote ${outPath}`);
  if (errors.length) {
    for (const e of errors) console.error(`ERROR parsing ${e}`);
    process.exit(1);
  }
}

// Run only when executed directly, so tests can import the helpers.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
