// Concurrency limiter and retry helper for agent calls.
// The cap keeps us inside Claude API rate limits and Netlify's concurrent function limits.
import { ApiError } from "./api.js";

export const MAX_IN_FLIGHT = 4;
export const MAX_ATTEMPTS = 4;
export const BASE_DELAY_MS = 1000;

const RETRYABLE_STATUS = new Set([429, 502, 503, 529]);
const NEVER_RETRY_STATUS = new Set([400, 401, 413]);

export function abortError() {
  return new DOMException("The run was stopped.", "AbortError");
}

// Returns run(fn, signal): runs fn() when a slot is free. A queued task whose signal aborts
// is rejected without ever starting.
export function createPool(limit = MAX_IN_FLIGHT) {
  let active = 0;
  const queue = [];
  const next = () => {
    while (active < limit && queue.length) {
      const job = queue.shift();
      if (job.signal?.aborted) {
        job.reject(abortError());
        continue;
      }
      active++;
      Promise.resolve()
        .then(job.fn)
        .then(job.resolve, job.reject)
        .finally(() => {
          active--;
          next();
        });
    }
  };
  const run = (fn, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(abortError());
      queue.push({ fn, signal, resolve, reject });
      next();
    });
  run.stats = () => ({ active, queued: queue.length });
  return run;
}

export function isRetryable(err) {
  if (!err || err.name === "AbortError") return false;
  if (err instanceof ApiError) {
    if (NEVER_RETRY_STATUS.has(err.status) || err.code === "timeout" || err.status === 504) return false;
    return err.retryable || RETRYABLE_STATUS.has(err.status);
  }
  // fetch() rejects with TypeError on network failures (connection reset, DNS, offline).
  return err instanceof TypeError;
}

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// Backoff for attempt n (0-based): 1s * 2^n, with +/-50% jitter so parallel calls that failed
// together don't retry together. A server-sent retry_after (seconds) is a floor.
export function backoffMs(attempt, err, { baseMs = BASE_DELAY_MS, random = Math.random } = {}) {
  const exp = baseMs * 2 ** attempt * (0.5 + random());
  const floor = (Number(err?.retry_after) || 0) * 1000;
  return Math.round(Math.max(exp, floor));
}

// Runs fn(attempt) up to maxAttempts times. onRetry({attempt, delay, error}) fires before each wait.
export async function withRetry(fn, { signal, onRetry, maxAttempts = MAX_ATTEMPTS, baseMs = BASE_DELAY_MS, wait = sleep } = {}) {
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      return await fn(attempt);
    } catch (err) {
      if (signal?.aborted) throw abortError();
      if (attempt + 1 >= maxAttempts || !isRetryable(err)) throw err;
      const delay = backoffMs(attempt, err, { baseMs });
      onRetry?.({ attempt: attempt + 1, delay, error: err });
      await wait(delay, signal);
    }
  }
}
