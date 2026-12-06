import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

export type AgentRun = Tables<"agent_runs">;

// agent_runs is read-only for learners (RLS); writes use the service-role client and always
// filter by user_id.

export async function insertRun(
  admin: Db,
  row: Pick<AgentRun, "user_id" | "agent" | "task" | "provider" | "model" | "prompt_version" | "status"> & {
    input: unknown;
    manual_prompt?: string | null;
    idempotency_key?: string | null;
  },
): Promise<AgentRun> {
  const { data, error } = await admin
    .from("agent_runs")
    .insert({ ...row, input: asJson(row.input) })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function findRunByIdempotencyKey(admin: Db, userId: string, key: string): Promise<AgentRun | null> {
  const { data, error } = await admin.from("agent_runs").select("*").eq("user_id", userId).eq("idempotency_key", key).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getRun(db: Db, userId: string, runId: string): Promise<AgentRun | null> {
  const { data, error } = await db.from("agent_runs").select("*").eq("user_id", userId).eq("id", runId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateRun(
  admin: Db,
  userId: string,
  runId: string,
  patch: Partial<Omit<AgentRun, "output" | "validation_errors">> & { output?: unknown; validation_errors?: unknown },
): Promise<void> {
  const { output, validation_errors, ...rest } = patch;
  const { error } = await admin
    .from("agent_runs")
    .update({
      ...rest,
      ...(output !== undefined ? { output: asJson(output) } : {}),
      ...(validation_errors !== undefined ? { validation_errors: asJson(validation_errors) } : {}),
    })
    .eq("user_id", userId)
    .eq("id", runId);
  if (error) throw error;
}

export async function listRuns(db: Db, userId: string, limit = 50): Promise<AgentRun[]> {
  const { data, error } = await db
    .from("agent_runs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function monthCostUsd(db: Db, userId: string, sinceIso: string): Promise<number> {
  const { data, error } = await db.from("agent_runs").select("cost_usd").eq("user_id", userId).gte("created_at", sinceIso);
  if (error) throw error;
  return data.reduce((a, r) => a + Number(r.cost_usd), 0);
}

export async function countPendingManualRuns(db: Db, userId: string): Promise<number> {
  const { count, error } = await db.from("agent_runs").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "awaiting_manual");
  if (error) throw error;
  return count ?? 0;
}
