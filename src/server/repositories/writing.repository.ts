import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

export type WritingSubmission = Tables<"writing_submissions">;
export type WritingFeedback = Tables<"writing_feedback">;

export async function insertSubmission(
  db: Db,
  row: { user_id: string; question_type: WritingSubmission["question_type"]; prompt_snapshot: unknown; text_ko: string; char_count: number; time_spent_sec: number | null },
): Promise<WritingSubmission> {
  const { data, error } = await db
    .from("writing_submissions")
    .insert({ ...row, prompt_snapshot: asJson(row.prompt_snapshot), status: "queued" })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

/** Server-only fields (status, agent_run_id): service-role client. */
export async function updateSubmission(admin: Db, userId: string, id: string, patch: Partial<Pick<WritingSubmission, "status" | "agent_run_id" | "test_attempt_id" | "exercise_id">>) {
  const { error } = await admin.from("writing_submissions").update(patch).eq("user_id", userId).eq("id", id);
  if (error) throw error;
}

export async function getSubmission(db: Db, userId: string, id: string): Promise<WritingSubmission | null> {
  const { data, error } = await db.from("writing_submissions").select("*").eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getSubmissionByRun(db: Db, userId: string, runId: string): Promise<WritingSubmission | null> {
  const { data, error } = await db.from("writing_submissions").select("*").eq("user_id", userId).eq("agent_run_id", runId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listSubmissions(db: Db, userId: string, limit = 30) {
  const { data, error } = await db
    .from("writing_submissions")
    .select("*, writing_feedback(score, max_score)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function getFeedback(db: Db, userId: string, submissionId: string): Promise<WritingFeedback | null> {
  const { data, error } = await db.from("writing_feedback").select("*").eq("user_id", userId).eq("submission_id", submissionId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertFeedback(
  admin: Db,
  row: { submission_id: string; user_id: string; score: number; max_score: number; rubric: unknown; corrections: unknown; model_answer: string; confidence: number; agent_run_id: string },
) {
  const { error } = await admin
    .from("writing_feedback")
    .insert({ ...row, rubric: asJson(row.rubric), corrections: asJson(row.corrections) });
  if (error) throw error;
}
