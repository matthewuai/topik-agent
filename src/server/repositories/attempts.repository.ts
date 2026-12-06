import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

/** Reads the hidden answer key. `admin` must be the service-role client. */
export async function getExerciseKey(admin: Db, exerciseId: string) {
  const { data, error } = await admin.from("exercises").select("id, answer_key, explanation, points").eq("id", exerciseId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Server-written attempt (learners cannot insert). `admin` must be the service-role client. */
export async function insertAttempt(
  admin: Db,
  row: { user_id: string; exercise_id: string; session_id?: string | null; response: unknown; is_correct: boolean; score: number; time_spent_sec?: number | null },
): Promise<Tables<"exercise_attempts">> {
  const { data, error } = await admin
    .from("exercise_attempts")
    .insert({ ...row, response: asJson(row.response) })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function canSeeExercise(db: Db, exerciseId: string): Promise<boolean> {
  const { data, error } = await db.from("exercises").select("id").eq("id", exerciseId).maybeSingle();
  if (error) throw error;
  return data !== null;
}
