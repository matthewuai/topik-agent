import "server-only";
import { startAgentRun } from "@/server/agents/core/run-agent";
import { AGENTS, type AgentKey } from "@/server/agents/registry";

/** Starts a manual run (the prompt goes to the AI inbox). */
export async function startJob(userId: string, key: AgentKey, input: unknown, idempotencyKey?: string) {
  return startAgentRun(AGENTS[key], input, { userId, idempotencyKey });
}
