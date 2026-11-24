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

test("only high/medium contradictions turn met into partial", () => {
  const findings = [{ control_id: "6.2", status: "met", changes: [] }, { control_id: "6.3", status: "met", changes: [] }];
  const n = applyContradictions(findings, [
    { control_ids: ["6.2"], severity: "high", explanation: "x", doc_a: "a", doc_b: "b" },
    { control_ids: ["6.3"], severity: "low", explanation: "y", doc_a: "a", doc_b: "b" },
  ]);
  assert.equal(n, 1);
  assert.equal(findings[0].status, "partial");
  assert.equal(findings[1].status, "met");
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
