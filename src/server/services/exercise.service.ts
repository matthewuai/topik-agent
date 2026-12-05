import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { answerKeySchema, grade, type ExerciseResponse } from "@/server/domain/scoring";
import type { Db } from "@/server/supabase-types";
import { canSeeExercise, getExerciseKey, insertAttempt } from "@/server/repositories/attempts.repository";

export type AttemptResult =
  | { ok: true; isCorrect: boolean; score: number; correct: unknown; explanation: unknown }
  | { ok: false; reason: "not_found" | "no_key" };

/**
 * Grades an objective exercise in code. Visibility is checked with the learner's RLS client;
 * the key is read and the attempt written with the service role (learners can't forge scores).
 */
export async function submitAttempt(
  db: Db,
  userId: string,
  exerciseId: string,
  response: ExerciseResponse,
  opts: { sessionId?: string | null; timeSpentSec?: number | null } = {},
): Promise<AttemptResult> {
  if (!(await canSeeExercise(db, exerciseId))) return { ok: false, reason: "not_found" };
  const admin = createAdminClient();
  const row = await getExerciseKey(admin, exerciseId);
  const key = answerKeySchema.safeParse(row?.answer_key);
  if (!row || !key.success) return { ok: false, reason: "no_key" };

  const result = grade(key.data, response, Number(row.points));
  await insertAttempt(admin, {
    user_id: userId,
    exercise_id: exerciseId,
    session_id: opts.sessionId ?? null,
    response,
    is_correct: result.isCorrect,
    score: result.score,
    time_spent_sec: opts.timeSpentSec ?? null,
  });
  return { ok: true, ...result, correct: key.data, explanation: row.explanation };
}
