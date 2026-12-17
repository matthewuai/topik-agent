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

const PAGE = 1000;

/** Reads every page of a query (PostgREST caps one response at 1,000 rows). */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

/** Raw activity since `sinceIso` for the motivation layer (timestamps only, bucketed by the service). */
export async function listActivitySince(db: Db, userId: string, sinceIso: string, sinceDate: string) {
  const [sessions, reviews, attempts, tasks, mocks] = await Promise.all([
    readAll((f, t) =>
      db.from("study_sessions").select("started_at, active_seconds").eq("user_id", userId).gte("started_at", sinceIso).order("started_at").range(f, t),
    ),
    readAll((f, t) => db.from("vocabulary_reviews").select("reviewed_at").eq("user_id", userId).gte("reviewed_at", sinceIso).order("reviewed_at").range(f, t)),
    readAll((f, t) =>
      db.from("exercise_attempts").select("created_at, is_correct").eq("user_id", userId).gte("created_at", sinceIso).order("created_at").range(f, t),
    ),
    readAll((f, t) =>
      db.from("daily_tasks").select("task_date").eq("user_id", userId).eq("status", "done").gte("task_date", sinceDate).order("task_date").range(f, t),
    ),
    db.from("test_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).not("submitted_at", "is", null),
  ]);
  if (mocks.error) throw mocks.error;
  return { sessions, reviews, attempts, tasks, mocksTaken: mocks.count ?? 0 };
}
