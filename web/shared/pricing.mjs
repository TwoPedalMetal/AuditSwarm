// Estimated USD per million tokens, by model tier (Claude API list prices, cached 2026-11).
// Cache writes (5-minute TTL) bill at 1.25x input. Check https://platform.claude.com/docs/en/about-claude/pricing.
export const PRICES = {
  opus: { input: 4, output: 20, cache_read: 0.2 },
  sonnet: { input: 2, output: 10, cache_read: 0.1 },
  haiku: { input: 0.1, output: 0.5, cache_read: 0.01 },
};
export const FAST_MULTIPLIER = 2; // fast mode on Opus bills 2x standard

// usage: { input, cache_read, cache_write, output }, tier: opus|sonnet|haiku
export function estimateCost(usage, tier, { fast = false } = {}) {
  const p = PRICES[tier] || PRICES.sonnet;
  const u = usage || {};
  const usd =
    ((u.input || 0) * p.input + (u.cache_write || 0) * p.input * 1.25 + (u.cache_read || 0) * p.cache_read + (u.output || 0) * p.output) / 1e6;
  return fast ? usd * FAST_MULTIPLIER : usd;
}
