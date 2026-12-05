import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGENT_MODELS } from "@/server/agents/models";
import type { Db } from "@/server/supabase-types";
import { findRunByIdempotencyKey, getRun, insertRun, updateRun, type AgentRun } from "@/server/repositories/agent-runs.repository";
import { manualPromptText, renderPrompt, repairPromptText } from "./prompt-loader";
import type { AgentDefinition } from "./types";
import { validateAgentOutput } from "./validate-output";

/** Manual mode allows the first paste plus one repair paste; then the run is invalid_output. */
export const MAX_MANUAL_ATTEMPTS = 2;

export type StartResult = { ok: true; run: AgentRun } | { ok: false; error: "invalid_input"; details: string[] };

/**
 * Pipeline steps 1–5 for the manual provider: parse input → render prompt → record the run as
 * `awaiting_manual` with the prompt the learner copies into claude.ai. Idempotent per key.
 */
export async function startAgentRun(
  def: AgentDefinition,
  rawInput: unknown,
  ctx: { userId: string; idempotencyKey?: string },
): Promise<StartResult> {
  const input = def.input.safeParse(rawInput);
  if (!input.success) return { ok: false, error: "invalid_input", details: input.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };

  const admin = createAdminClient();
  if (ctx.idempotencyKey) {
    const existing = await findRunByIdempotencyKey(admin, ctx.userId, ctx.idempotencyKey);
    if (existing) return { ok: true, run: existing };
  }
  const prompt = renderPrompt(def, input.data);
  const run = await insertRun(admin, {
    user_id: ctx.userId,
    agent: def.name,
    task: def.task,
    provider: "manual",
    model: AGENT_MODELS[def.name],
    prompt_version: prompt.promptVersion,
    status: "awaiting_manual",
    input: input.data,
    manual_prompt: manualPromptText(prompt),
    idempotency_key: ctx.idempotencyKey ?? null,
  });
  return { ok: true, run };
}

export type CompleteResult<T> =
  | { ok: true; data: T; run: AgentRun }
  | { ok: false; error: "not_found" | "not_pending"; run?: AgentRun }
  | { ok: false; error: "invalid_output"; errors: string[]; repairPrompt: string; final: boolean };

/**
 * Pipeline steps 6–8 for a pasted reply: Zod → validate() → persist (via the caller's service
 * callback) → mark succeeded. Invalid output is never persisted.
 */
export async function completeManualRun<T>(
  db: Db,
  def: AgentDefinition,
  userId: string,
  runId: string,
  pasted: string,
  persist: (data: T, run: AgentRun) => Promise<void>,
  now = new Date(),
): Promise<CompleteResult<T>> {
  const run = await getRun(db, userId, runId);
  if (!run) return { ok: false, error: "not_found" };
  if (run.status !== "awaiting_manual") return { ok: false, error: "not_pending", run };

  const admin = createAdminClient();
  const attempts = run.attempts + 1;
  const result = validateAgentOutput<T>(def, run.input, pasted);
  if (!result.ok) {
    const final = attempts >= MAX_MANUAL_ATTEMPTS;
    await updateRun(admin, userId, runId, {
      attempts,
      validation_errors: result.errors,
      status: final ? "invalid_output" : "awaiting_manual",
      ...(final ? { finished_at: now.toISOString() } : {}),
    });
    return { ok: false, error: "invalid_output", errors: result.errors, repairPrompt: repairPromptText(result.errors, def), final };
  }

  await persist(result.data, run);
  await updateRun(admin, userId, runId, {
    attempts,
    output: result.data,
    validation_errors: null,
    status: "succeeded",
    cost_usd: 0,
    latency_ms: Math.max(0, now.getTime() - new Date(run.created_at).getTime()),
    finished_at: now.toISOString(),
  });
  return { ok: true, data: result.data, run };
}
