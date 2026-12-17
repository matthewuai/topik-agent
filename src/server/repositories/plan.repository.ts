import "server-only";
import type { DailyTaskDraft, StudyWeekDraft, SyllabusWeek, WeekTargets } from "@/server/domain/plan-generator";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

export type StudyPlan = Tables<"study_plans">;
export type StudyWeek = Tables<"study_weeks">;

export async function listSyllabus(db: Db): Promise<SyllabusWeek[]> {
  const { data, error } = await db.from("syllabus_weeks").select("week_number, phase, theme_vi, targets, focus_notes").order("week_number");
  if (error) throw error;
  return data.map((r) => ({ ...r, targets: r.targets as unknown as WeekTargets }));
}

export async function getActivePlan(db: Db, userId: string): Promise<StudyPlan | null> {
  const { data, error } = await db.from("study_plans").select("*").eq("user_id", userId).eq("is_active", true).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertPlan(
  db: Db,
  userId: string,
  goalId: string,
  startDate: string,
  dailySplit: Record<string, unknown>,
  weeks: StudyWeekDraft[],
): Promise<StudyPlan> {
  const { data: plan, error } = await db
    .from("study_plans")
    .insert({ user_id: userId, goal_id: goalId, start_date: startDate, weeks: weeks.length, daily_split: asJson(dailySplit) })
    .select("*")
    .single();
  if (error) throw error;
  const { error: wErr } = await db.from("study_weeks").insert(
    weeks.map((w) => ({ ...w, targets: asJson(w.targets), user_id: userId, plan_id: plan.id })),
  );
  if (wErr) throw wErr;
  return plan;
}

export async function listPlanWeeks(db: Db, userId: string, planId: string): Promise<StudyWeek[]> {
  const { data, error } = await db.from("study_weeks").select("*").eq("user_id", userId).eq("plan_id", planId).order("week_number");
  if (error) throw error;
  return data;
}

export async function insertDailyTasks(db: Db, userId: string, weekId: string, date: string, tasks: DailyTaskDraft[]): Promise<void> {
  if (tasks.length === 0) return;
  const { error } = await db.from("daily_tasks").upsert(
    tasks.map((t) => ({ ...t, payload: asJson(t.payload), user_id: userId, week_id: weekId, task_date: date })),
    { onConflict: "user_id,task_date,skill,sort_order", ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function countPublishedAudio(db: Db): Promise<number> {
  const { count, error } = await db.from("audio_assets").select("id", { count: "exact", head: true }).eq("status", "published");
  if (error) throw error;
  return count ?? 0;
}

export async function getWeek(db: Db, userId: string, weekId: string): Promise<StudyWeek | null> {
  const { data, error } = await db.from("study_weeks").select("*").eq("user_id", userId).eq("id", weekId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateWeekTargets(db: Db, userId: string, weekId: string, targets: WeekTargets, note: string) {
  const { data: cur, error: e1 } = await db.from("study_weeks").select("targets").eq("user_id", userId).eq("id", weekId).single();
  if (e1) throw e1;
  const merged = { ...(cur.targets as Record<string, unknown>), ...targets };
  const { error } = await db.from("study_weeks").update({ targets: asJson(merged), focus_notes: note }).eq("user_id", userId).eq("id", weekId);
  if (error) throw error;
}

export async function getSyllabusWeek(db: Db, week: number) {
  const { data, error } = await db.from("syllabus_weeks").select("week_number, phase, theme_vi, theme_en, level_target").eq("week_number", week).maybeSingle();
  if (error) throw error;
  return data;
}
