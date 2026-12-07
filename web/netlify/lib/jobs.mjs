// Baseline jobs: the background function writes progress and the final result to Netlify Blobs
// under a job id; the browser polls /api/baseline-status until the job is done.
// - The browser makes the job id (128 random bits, hex), so the background function, which
//   answers 202 before it runs, never has to return anything.
// - Stored: state, output-token progress, and the final result event (findings with short
//   quotes, same as a saved run; D-018). The documents themselves are never stored.
// - A finished or failed job is deleted when the browser reads it.
export const JOB_RE = /^[0-9a-f]{32}$/;
export const jobKey = (id) => `jobs/${id}`;
export const JOB_BUDGET_MS = 13 * 60_000; // background functions get 15 minutes
export const MAX_ATTEMPTS = 5;

// Reads one NDJSON Response from runStage; calls onProgress(tokens); returns the final event.
export async function readStageResponse(res, onProgress = () => {}) {
  if (!res.ok || !res.body) {
    let message = `Request failed (${res.status}).`;
    try {
      message = (await res.json()).error || message;
    } catch {
      /* not JSON */
    }
    return { type: "error", message, status: res.status, retryable: false };
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let last = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const ev = JSON.parse(line);
      if (ev.type === "progress") onProgress(ev.output_tokens);
      else last = ev;
    }
  }
  return last || { type: "error", message: "The baseline call ended without a result.", status: 502, retryable: false };
}

// Runs the baseline with retries on rate limits / overload, writing state to the store.
// run(): Promise<Response> (one attempt). sleep and now are injectable for tests.
export async function runJob(store, id, run, { sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now } = {}) {
  const started = now();
  let attempts = 0;
  let lastWrite = 0;
  const write = (rec) => store.setJSON(jobKey(id), { ...rec, started_at: new Date(started).toISOString(), attempts });
  await write({ state: "running", output_tokens: 0 });
  for (;;) {
    attempts++;
    const ev = await readStageResponse(await run(), (tokens) => {
      if (now() - lastWrite > 5_000) {
        lastWrite = now();
        write({ state: "running", output_tokens: tokens }).catch(() => {});
      }
    });
    if (ev.type === "result") return write({ state: "done", result: ev });
    const elapsed = now() - started;
    const wait = Math.min(60_000, Math.max(Number(ev.retry_after) * 1000 || 0, 10_000 * 2 ** (attempts - 1)));
    if (!ev.retryable || attempts >= MAX_ATTEMPTS || elapsed + wait > JOB_BUDGET_MS) {
      return write({ state: "error", error: { message: ev.message || "The baseline failed.", status: ev.status || 500 } });
    }
    await write({ state: "waiting", output_tokens: 0, note: `${ev.message || "Rate limited"} Retrying in ${Math.round(wait / 1000)} s.` });
    await sleep(wait);
  }
}
