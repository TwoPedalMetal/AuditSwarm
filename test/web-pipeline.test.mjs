// Tests for the browser pipeline's code-only steps and wave order (web/src/pipeline.js),
// with fetch mocked so no network or model is involved.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runSwarm, applyContradictions, normalizeFindings } from "../web/src/pipeline.js";

const fw = JSON.parse(readFileSync(new URL("../framework/cis-ig1-scope.json", import.meta.url), "utf8"));
const team = { agents: [], framework: { domains: fw.domains, controls: fw.controls } };
const DOC = { name: "policy.md", text: "# Policy\n\nEvery administrator account requires multi-factor authentication at every login.\n" };
const QUOTE = "Every administrator account requires multi-factor authentication";

globalThis.sessionStorage = { getItem: () => "pw", setItem() {}, removeItem() {} };

function ndjson(data) {
  const body = JSON.stringify({ type: "result", stage: "x", agent: "x", model: "m", tier: "sonnet", fast: false, usage: { input: 10, cache_read: 0, cache_write: 0, output: 5 }, data }) + "\n";
  return new Response(body, { status: 200, headers: { "content-type": "application/x-ndjson" } });
}

test("normalizeFindings keeps one finding per control and fills gaps as missing", () => {
  const controls = fw.controls.filter((c) => c.domain === "identity-access");
  const out = normalizeFindings([{ control_id: "6.5", status: "met" }, { control_id: "99.9", status: "met" }, { control_id: "6.5", status: "missing" }], controls);
  assert.equal(out.length, controls.length);
  assert.equal(out.find((f) => f.control_id === "6.5").status, "met");
  assert.ok(out.find((f) => f.control_id === "5.2").server_filled);
});

test("contradictions downgrade only met controls whose own evidence is contradicted", () => {
  const A = "Multi-factor authentication is required on all accounts, including administrator accounts.";
  const B = "This login does not use multi-factor authentication because the vendor's remote support tool does not support it.";
  const findings = [
    { control_id: "6.5", status: "met", evidence_quote: A, changes: [] },
    // Named in the contradiction, but its evidence is a different sentence (the live-run case).
    { control_id: "6.3", status: "met", evidence_quote: "MFA is required for every internet-facing service we use, including Microsoft 365 email.", changes: [] },
    { control_id: "6.2", status: "met", evidence_quote: "Accounts are disabled on the last working day by the Office Manager.", changes: [] },
  ];
  const n = applyContradictions(findings, [
    { control_ids: ["6.5", "6.3"], severity: "high", explanation: "x", doc_a: "a.md", quote_a: `**${A.toUpperCase()}**`, doc_b: "b.md", quote_b: B },
    { control_ids: ["6.2"], severity: "low", explanation: "y", doc_a: "a.md", quote_a: findings[2].evidence_quote, doc_b: "b.md", quote_b: B },
  ]);
  assert.equal(n, 1);
  assert.equal(findings[0].status, "partial", "6.5: its evidence is quote_a (case/markdown-insensitive)");
  assert.equal(findings[1].status, "met", "6.3: named, but its evidence isn't contradicted");
  assert.equal(findings[2].status, "met", "low severity never downgrades");
});

test("runSwarm: citation check, verifier downgrade-only, no rationale to the verifier, failed assessor", async () => {
  const calls = [];
  globalThis.fetch = async (path, init) => {
    const body = JSON.parse(init.body);
    calls.push({ path, body });
    switch (path) {
      case "/api/scope": return ndjson({ documents: [], notes: "" });
      case "/api/assess":
        if (body.domain === "asset-inventory") return new Response(JSON.stringify({ error: "bad" }), { status: 400 });
        if (body.domain !== "identity-access") return ndjson({ findings: [] });
        return ndjson({ findings: [
          { control_id: "6.5", status: "met", evidence_quote: QUOTE, source_doc: "policy.md", rationale: "secret reasoning", remediation: "", confidence: "high" },
          { control_id: "6.3", status: "met", evidence_quote: QUOTE, source_doc: "policy.md", rationale: "r", remediation: "", confidence: "high" },
          { control_id: "5.2", status: "met", evidence_quote: "This sentence is not in the document at all.", source_doc: "policy.md", rationale: "r", remediation: "", confidence: "high" },
        ] });
      case "/api/verify": return ndjson({ verdicts: [
        { control_id: "6.5", verdict: "upheld", final_status: "met", reason: "ok" },
        { control_id: "6.3", verdict: "downgraded", final_status: "partial", reason: "scope" },
      ] });
      case "/api/consistency": return ndjson({ contradictions: [] });
      case "/api/plan": return ndjson({ fixes: [] });
      case "/api/report": return ndjson({ executive_summary: "s", report_markdown: "" });
      default: return new Response("{}", { status: 404 });
    }
  };
  const res = await runSwarm([DOC], { team });
  const f = (id) => res.findings.find((x) => x.control_id === id);
  assert.equal(res.findings.length, 32);
  assert.equal(f("6.5").status, "met");
  assert.equal(f("6.3").status, "partial");
  assert.equal(f("5.2").status, "not_evidenced");
  assert.equal(res.stats.rejected_citations, 1);
  assert.equal(res.stats.downgrades, 1);
  assert.deepEqual(res.stats.failed_domains, ["asset-inventory"]);
  assert.equal(f("1.1").status, "not_evidenced");
  assert.equal(f("1.1").rationale, "assessor failed");
  const verify = calls.filter((c) => c.path === "/api/verify");
  assert.equal(verify.length, 1, "only domains with met/partial claims are verified");
  for (const claim of verify[0].body.claims) assert.deepEqual(Object.keys(claim).sort(), ["control_id", "evidence_quote", "source_doc", "status"]);
  assert.ok(!JSON.stringify(verify[0].body).includes("secret reasoning"));
  assert.ok(res.summary.cost_usd > 0);
  assert.equal(res.summary.calls, calls.length);
});

test("attributeMisses names the step where each swarm miss went wrong", async () => {
  const { attributeMisses } = await import("../web/src/analysis.js");
  const swarm = {
    findings: [
      // Assessor right, a later check changed it -> blamed on that step.
      { control_id: "6.3", assessor_status: "met", status: "partial", changes: [{ step: "contradiction", from: "met", to: "partial", reason: "r" }] },
      // Assessor already wrong -> blamed on the assessor.
      { control_id: "17.2", assessor_status: "partial", status: "partial", changes: [] },
      // Matches an also-accepted status -> not a miss.
      { control_id: "5.3", assessor_status: "missing", status: "missing", changes: [] },
      { control_id: "1.1", assessor_status: "met", status: "met", changes: [] },
    ],
    score: {
      per_control: [
        { control_id: "6.3", expected: "met", match: false },
        { control_id: "17.2", expected: "met", match: false },
        { control_id: "5.3", expected: "partial", also_accept: ["missing"], match: true },
        { control_id: "1.1", expected: "met", match: true },
      ],
    },
  };
  const m = attributeMisses(swarm);
  assert.deepEqual(m.map((x) => [x.control_id, x.stage]), [["6.3", "contradiction"], ["17.2", "assessor"]]);
});
