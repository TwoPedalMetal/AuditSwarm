// Browser-side calls to the Netlify Functions. The Anthropic API key never touches this code:
// every Claude call happens server-side, and the browser only sends the shared app password.

const PASSWORD_KEY = "auditswarm-app-password";

// sessionStorage (not localStorage): the password is forgotten when the tab closes.
export function getPassword() {
  try {
    return sessionStorage.getItem(PASSWORD_KEY) || "";
  } catch {
    return "";
  }
}
export function setPassword(value) {
  try {
    if (value) sessionStorage.setItem(PASSWORD_KEY, value);
    else sessionStorage.removeItem(PASSWORD_KEY);
  } catch {
    /* storage unavailable (private mode): the user will be asked again */
  }
}

const RETRYABLE_STATUS = new Set([429, 502, 503, 529]);

export class ApiError extends Error {
  constructor(message, { status = 0, code = "", retryable = false, retry_after = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    this.retry_after = retry_after;
  }
}

function retryAfterSeconds(res, data) {
  const fromBody = Number(data?.retry_after);
  if (Number.isFinite(fromBody) && fromBody > 0) return fromBody;
  const header = Number(res.headers.get("retry-after"));
  return Number.isFinite(header) && header > 0 ? header : 0;
}

export async function post(path, body, { signal, password } = {}) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-app-password": password ?? getPassword() },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let data = {};
    try {
      data = await res.json();
    } catch {
      /* not JSON (e.g. a platform timeout or error page) */
    }
    const opts = {
      status: res.status,
      code: data.code || (res.status === 504 ? "timeout" : ""),
      retryable: RETRYABLE_STATUS.has(res.status),
      retry_after: retryAfterSeconds(res, data),
    };
    if (res.status === 404) throw new ApiError("The API isn't available. Run the app with `netlify dev` or deploy it to Netlify.", opts);
    if (res.status === 504) throw new ApiError("The server hit its time limit before the agent finished.", opts);
    throw new ApiError(typeof data.error === "string" ? data.error : `Request failed (${res.status}).`, opts);
  }
  return res;
}

export async function postJson(path, body, opts) {
  return (await post(path, body, opts)).json();
}

// Calls an agent endpoint and reads its NDJSON stream. Returns the `result` event.
// onProgress(outputTokens) fires for each progress line.
export async function streamStage(path, body, { onProgress, signal } = {}) {
  const res = await post(path, body, { signal });
  if (!res.body) throw new ApiError("The server sent an empty response.", { code: "empty" });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result = null;
  const handle = (line) => {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      throw new ApiError("The server sent a malformed line.", { code: "bad_stream" });
    }
    if (event.type === "progress") onProgress?.(Number(event.output_tokens) || 0);
    else if (event.type === "error") {
      throw new ApiError(String(event.message || "The agent call failed."), {
        status: Number(event.status) || 0,
        code: event.code || "",
        retryable: Boolean(event.retryable),
        retry_after: Number(event.retry_after) || 0,
      });
    } else if (event.type === "result") result = event;
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line) handle(line);
      }
    }
    if (buffer.trim()) handle(buffer.trim());
  } finally {
    reader.releaseLock?.();
  }
  // A stream that ends without a result was almost always cut off by the function time limit.
  if (!result) throw new ApiError("The answer was cut off before it finished (the server likely hit its time limit).", { code: "timeout" });
  return result;
}

// ---------- background jobs (the single-call baseline) ----------
// Starts a Netlify background function (it answers 202 at once) and polls its status until the
// result is stored. The browser picks the job id: 128 random bits, so it can't be guessed.
const sleepFor = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(Object.assign(new Error("Stopped."), { name: "AbortError" }));
    }, { once: true });
  });

export async function runBackgroundJob(startPath, statusPath, body, { signal, onProgress, onNote, pollMs = 3000, startTimeoutMs = 90_000, maxMs = 15 * 60_000 } = {}) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const job = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  await post(startPath, { ...body, job }, { signal });
  const t0 = Date.now();
  let pollFailures = 0;
  for (;;) {
    await sleepFor(pollMs, signal);
    let rec;
    try {
      rec = await postJson(statusPath, { job }, { signal });
      pollFailures = 0;
    } catch (err) {
      // A missed poll doesn't stop the job; give up only after several in a row.
      if (err?.name === "AbortError" || err?.status === 401 || ++pollFailures >= 5) throw err;
      continue;
    }
    // server_attempts: how many times the job called the API (rate-limit retries happen server-side).
    if (rec.state === "done") return { ...rec.result, server_attempts: Number(rec.attempts) || 1 };
    if (rec.state === "error") throw new ApiError(rec.error?.message || "The background job failed.", { status: rec.error?.status || 500 });
    if (rec.state === "pending" && Date.now() - t0 > startTimeoutMs) {
      throw new ApiError("The baseline job didn't start. Check the password and try again.", { code: "timeout" });
    }
    if (rec.state === "running") onProgress?.(Number(rec.output_tokens) || 0);
    onNote?.(rec.state === "waiting" ? String(rec.note || "Waiting to retry…") : "");
    if (Date.now() - t0 > maxMs) throw new ApiError("The baseline job took longer than 15 minutes.", { code: "timeout" });
  }
}
