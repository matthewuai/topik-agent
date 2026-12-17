import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

export type Snapshot = Tables<"progress_snapshots">;

/** Cards in the review state count as "known". Head counts, so the 1,000-row response cap doesn't apply. */
export async function countKnownCards(db: Db, userId: string) {
  const base = () => db.from("vocabulary_cards").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("state", 2);
  const [words, grammar] = await Promise.all([base().not("vocabulary_id", "is", null), base().not("grammar_id", "is", null)]);
  if (words.error) throw words.error;
  if (grammar.error) throw grammar.error;
  return { words: words.count ?? 0, grammar: grammar.count ?? 0 };
}

/** Server-written (service role). */
export async function upsertSnapshot(
  admin: Db,
  row: Omit<Snapshot, "id" | "created_at" | "minutes_by_skill" | "accuracy_by_skill" | "predicted_score"> & {
    minutes_by_skill: unknown;
    accuracy_by_skill: unknown;
    predicted_score: unknown;
  },
) {
  const { error } = await admin.from("progress_snapshots").upsert(
    {
      ...row,
      minutes_by_skill: asJson(row.minutes_by_skill),
      accuracy_by_skill: asJson(row.accuracy_by_skill),
      predicted_score: row.predicted_score === null ? null : asJson(row.predicted_score),
    },
    { onConflict: "user_id,period,period_start" },
  );
  if (error) throw error;
}

export async function listSnapshots(db: Db, userId: string, period: "day" | "week", limit = 12): Promise<Snapshot[]> {
  const { data, error } = await db
    .from("progress_snapshots")
    .select("*")
    .eq("user_id", userId)
    .eq("period", period)
    .order("period_start", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function setSnapshotSummary(admin: Db, userId: string, period: "week", periodStart: string, summary: string, runId: string) {
  const { error } = await admin
    .from("progress_snapshots")
    .update({ summary_vi: summary, agent_run_id: runId })
    .eq("user_id", userId)
    .eq("period", period)
    .eq("period_start", periodStart);
  if (error) throw error;
}
