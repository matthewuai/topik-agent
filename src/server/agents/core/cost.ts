import "server-only";

// USD per million tokens, per model. Manual (Claude Pro copy-paste) runs cost 0.
// Intentionally empty while the api provider is disabled (cap 0): fill it from Anthropic's
// official pricing page in the same change that enables the api provider.
const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {};

export function costUsd(model: string, usage: { input: number; output: number; cacheRead?: number }): number {
  const p = PRICES[model];
  if (!p) return 0;
  return (usage.input * p.input + usage.output * p.output + (usage.cacheRead ?? 0) * p.cacheRead) / 1_000_000;
}
