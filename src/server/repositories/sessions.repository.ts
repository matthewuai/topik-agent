import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type StudySession = Tables<"study_sessions">;

export async function insertSession(db: Db, row: { user_id: string; skill: StudySession["skill"]; daily_task_id: string | null }) {
  const { data, error } = await db.from("study_sessions").insert(row).select("*").single();
  if (error) throw error;
  return data;
}

export async function getSession(db: Db, userId: string, id: string): Promise<StudySession | null> {
  const { data, error } = await db.from("study_sessions").select("*").eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateSession(db: Db, userId: string, id: string, patch: Partial<StudySession>) {
  const { error } = await db.from("study_sessions").update(patch).eq("user_id", userId).eq("id", id);
  if (error) throw error;
}

export async function listSessionsSince(db: Db, userId: string, sinceIso: string): Promise<StudySession[]> {
  const { data, error } = await db.from("study_sessions").select("*").eq("user_id", userId).gte("started_at", sinceIso).order("started_at");
  if (error) throw error;
  return data;
}
