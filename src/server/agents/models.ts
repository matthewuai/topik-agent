import "server-only";

// The only place model IDs live. Current setting: every agent runs in `manual` mode
// (prompt copied to claude.ai on the user's Claude Pro plan, JSON pasted back), so these
// IDs are recorded in agent_runs and used only if the `api` provider is enabled later.
export const MODELS = {
  fast: "claude-haiku-5-5",
  balanced: "claude-sonnet-5-5",
  best: "claude-opus-5-5",
} as const;

export type AgentName =
  | "orchestrator"
  | "planner"
  | "vocabulary"
  | "grammar"
  | "listening"
  | "reading"
  | "writing"
  | "exam"
  | "progress"
  | "gks";

export type AiProvider = "manual" | "api";

export const AGENT_MODELS: Record<AgentName, string> = {
  orchestrator: MODELS.fast,
  planner: MODELS.balanced,
  vocabulary: MODELS.fast,
  grammar: MODELS.balanced,
  listening: MODELS.balanced,
  reading: MODELS.balanced,
  writing: MODELS.best,
  exam: MODELS.balanced,
  progress: MODELS.balanced,
  gks: MODELS.best,
};

export const DEFAULT_PROVIDER: AiProvider = "manual";
