// Tests for the browser's concurrency limiter and retry policy (web/src/pool.js).
import test from "node:test";
import assert from "node:assert/strict";
import { createPool, withRetry, isRetryable, backoffMs } from "../web/src/pool.js";
import { ApiError } from "../web/src/api.js";

const noWait = () => Promise.resolve();

test("pool never runs more than the cap at once", async () => {
  const run = createPool(4);
  let active = 0, peak = 0;
  const job = () => run(async () => {
    active++; peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 5));
    active--;
  });
  await Promise.all(Array.from({ length: 12 }, job));
  assert.equal(peak, 4);
});

test("retryable errors are retried; 400/401/413 and timeouts are not", () => {
  assert.ok(isRetryable(new ApiError("x", { status: 529 })));
  assert.ok(isRetryable(new ApiError("x", { retryable: true })));
  assert.ok(isRetryable(new TypeError("Failed to fetch")));
  for (const status of [400, 401, 413]) assert.ok(!isRetryable(new ApiError("x", { status, retryable: true })));
  assert.ok(!isRetryable(new ApiError("x", { code: "timeout" })));
  assert.ok(!isRetryable(new DOMException("stop", "AbortError")));
});

test("withRetry stops after 4 attempts", async () => {
  let n = 0;
  await assert.rejects(withRetry(async () => { n++; throw new ApiError("busy", { status: 503 }); }, { wait: noWait }));
  assert.equal(n, 4);
});

test("withRetry succeeds after a transient failure and reports the retry", async () => {
  const retries = [];
  const out = await withRetry(async (a) => { if (a === 0) throw new ApiError("busy", { status: 529 }); return "ok"; }, { wait: noWait, onRetry: (r) => retries.push(r.attempt) });
  assert.equal(out, "ok");
  assert.deepEqual(retries, [1]);
});

test("backoff grows exponentially and honors retry_after", () => {
  assert.equal(backoffMs(0, null, { random: () => 0.5 }), 1000);
  assert.equal(backoffMs(2, null, { random: () => 0.5 }), 4000);
  assert.equal(backoffMs(0, { retry_after: 7 }, { random: () => 0.5 }), 7000);
});
