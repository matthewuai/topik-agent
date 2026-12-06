import "server-only";
import { DEFAULT_PROVIDER, type AgentName, type AiProvider } from "@/server/agents/models";

/**
 * Provider resolution (ADR-13): per-agent override in profiles.ai_provider_overrides →
 * budget guard (api only while under the monthly cap and a key exists) → default `manual`.
 * Current setting: cap 0 and no key, so every run is manual.
 */
export function resolveProvider(
  agent: AgentName,
  opts: { overrides: unknown; monthlyCapUsd: number; spentThisMonthUsd: number; hasApiKey: boolean },
): AiProvider {
  const overrides = (opts.overrides && typeof opts.overrides === "object" ? opts.overrides : {}) as Record<string, unknown>;
  const wanted = overrides[agent] === "api" || overrides[agent] === "manual" ? (overrides[agent] as AiProvider) : DEFAULT_PROVIDER;
  if (wanted === "api" && (!opts.hasApiKey || opts.spentThisMonthUsd >= opts.monthlyCapUsd)) return "manual";
  return wanted;
}
