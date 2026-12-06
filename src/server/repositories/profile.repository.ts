import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type Profile = Tables<"profiles">;
export type LearningGoal = Tables<"learning_goals">;

export async function getProfile(db: Db, userId: string): Promise<Profile | null> {
  const { data, error } = await db.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getActiveGoal(db: Db, userId: string): Promise<LearningGoal | null> {
  const { data, error } = await db
    .from("learning_goals")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  db: Db,
  userId: string,
  patch: Partial<Omit<Profile, "id" | "role" | "created_at" | "updated_at">>,
): Promise<void> {
  const { error } = await db.from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
}

export async function upsertActiveGoal(
  db: Db,
  userId: string,
  goal: Pick<LearningGoal, "target_level" | "exam_format" | "target_score" | "exam_date" | "gks_intake">,
): Promise<LearningGoal> {
  const existing = await getActiveGoal(db, userId);
  const query = existing
    ? db.from("learning_goals").update(goal).eq("id", existing.id).eq("user_id", userId)
    : db.from("learning_goals").insert({ ...goal, user_id: userId, is_active: true });
  const { data, error } = await query.select("*").single();
  if (error) throw error;
  return data;
}

/** Service-role only (cron): every learner who finished onboarding. */
export async function listOnboardedProfiles(admin: Db): Promise<Profile[]> {
  const { data, error } = await admin.from("profiles").select("*").not("onboarded_at", "is", null).limit(1000);
  if (error) throw error;
  return data;
}
