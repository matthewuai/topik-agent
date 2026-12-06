import "server-only";
import type { Db } from "@/server/supabase-types";

export async function listTasksBetween(db: Db, userId: string, from: string, to: string) {
  const { data, error } = await db.from("daily_tasks").select("*").eq("user_id", userId).gte("task_date", from).lte("task_date", to);
  if (error) throw error;
  return data;
}

export async function listAttemptsSince(db: Db, userId: string, sinceIso: string) {
  const { data, error } = await db
    .from("exercise_attempts")
    .select("is_correct, score, created_at, exercises(skill)")
    .eq("user_id", userId)
    .gte("created_at", sinceIso);
  if (error) throw error;
  return data.map((a) => ({
    is_correct: a.is_correct,
    score: a.score,
    created_at: a.created_at,
    skill: (a.exercises as { skill: string } | null)?.skill ?? "unknown",
  }));
}

export async function countReviewsSince(db: Db, userId: string, sinceIso: string) {
  const { data, error } = await db.from("vocabulary_reviews").select("rating").eq("user_id", userId).gte("reviewed_at", sinceIso);
  if (error) throw error;
  return { total: data.length, again: data.filter((r) => r.rating === 1).length };
}
