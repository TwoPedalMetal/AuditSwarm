// TEMPORARY DIAGNOSTIC — remove before merging to main.
// GET /api/heartbeat?seconds=70
// Streams one line per second (no Claude call, no secrets) so we can see exactly when Netlify
// cuts off a streamed function on this account. The docs say 60 s; a live run was cut at ~31 s.
// Open it in a browser on the Deploy Preview and note the last line that arrives.

const MAX_SECONDS = 90;

export default async (req) => {
  const url = new URL(req.url);
  const seconds = Math.min(MAX_SECONDS, Math.max(1, Number(url.searchParams.get("seconds")) || 70));
  const started = Date.now();
  const encoder = new TextEncoder();
  let timer;
  const body = new ReadableStream({
    start(controller) {
      // ~2 KB of padding first so browsers render the stream line by line instead of buffering.
      controller.enqueue(encoder.encode(`${" ".repeat(2048)}\nHeartbeat started; streaming for up to ${seconds} s.\n`));
      timer = setInterval(() => {
        const elapsed = Math.round((Date.now() - started) / 1000);
        controller.enqueue(encoder.encode(`alive at ${elapsed} s\n`));
        if (elapsed >= seconds) {
          clearInterval(timer);
          controller.enqueue(encoder.encode(`Finished: the function ran the full ${seconds} s.\n`));
          controller.close();
        }
      }, 1000);
    },
    cancel() {
      clearInterval(timer);
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
};

export const config = { path: "/api/heartbeat", method: "GET" };
