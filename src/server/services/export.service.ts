import "server-only";
import type { Db } from "@/server/supabase-types";

// Learner-owned tables, read through the RLS-scoped client (so only the caller's rows).
const OWN_TABLES = [
  "learning_goals",
  "study_plans",
  "study_weeks",
  "daily_tasks",
  "study_sessions",
  "vocabulary_cards",
  "vocabulary_reviews",
  "exercise_attempts",
  "writing_submissions",
  "writing_feedback",
  "test_attempts",
  "test_answers",
  "agent_runs",
  "progress_snapshots",
  "notifications",
  "gks_checklist",
] as const;

export async function exportUserData(db: Db, userId: string) {
  const { data: profile, error } = await db.from("profiles").select("*").eq("id", userId).single();
  if (error) throw error;
  const tables: Record<string, unknown[]> = {};
  for (const t of OWN_TABLES) {
    const { data, error: e } = await db.from(t).select("*").eq("user_id", userId).limit(50_000);
    if (e) throw e;
    tables[t] = data;
  }
  return { exported_at: new Date().toISOString(), format: "topik-agent-export/v1", profile, tables };
}
