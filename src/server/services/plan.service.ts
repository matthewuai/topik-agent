import "server-only";
import { studyDate } from "@/lib/dates";
import { buildDailyTasks, buildStudyWeeks, PHASE_SPLIT, weekForDate, type StudyWeekDraft, type WeekTargets } from "@/server/domain/plan-generator";
import type { Db } from "@/server/supabase-types";
import { getActiveGoal } from "@/server/repositories/profile.repository";
import { listTasksForDate } from "@/server/repositories/daily-tasks.repository";
import {
  countPublishedAudio,
  getActivePlan,
  insertDailyTasks,
  insertPlan,
  listPlanWeeks,
  listSyllabus,
  type StudyWeek,
} from "@/server/repositories/plan.repository";
import { countDueCards } from "@/server/repositories/srs.repository";

/** Creates the 36-week plan from the syllabus, starting today (learner's TZ). Idempotent. */
export async function ensurePlan(db: Db, userId: string, timezone: string, now = new Date()) {
  const existing = await getActivePlan(db, userId);
  if (existing) return existing;
  const goal = await getActiveGoal(db, userId);
  if (!goal) return null;
  const start = studyDate(now, timezone);
  const weeks = buildStudyWeeks(await listSyllabus(db), start);
  return insertPlan(db, userId, goal.id, start, { phases: PHASE_SPLIT }, weeks);
}

function toDraft(w: StudyWeek): StudyWeekDraft & { id: string } {
  return { ...w, theme: w.theme ?? "", targets: w.targets as unknown as WeekTargets };
}

/** Generates the day's tasks once (rule-based). Returns the tasks for that date. */
export async function ensureDailyTasks(db: Db, userId: string, timezone: string, dailyMinutes: number, now = new Date()) {
  const date = studyDate(now, timezone);
  const existing = await listTasksForDate(db, userId, date);
  if (existing.length > 0) return existing;

  const plan = await ensurePlan(db, userId, timezone, now);
  if (!plan) return [];
  const weeks = (await listPlanWeeks(db, userId, plan.id)).map(toDraft);
  const week = weekForDate(weeks, date) as (StudyWeekDraft & { id: string }) | null;
  if (!week) return [];

  const [dueReviews, audioCount] = await Promise.all([countDueCards(db, userId, now), countPublishedAudio(db)]);
  const tasks = buildDailyTasks({ week, date, dailyMinutes, dueReviews, hasListeningLibrary: audioCount > 0 });
  await insertDailyTasks(db, userId, week.id, date, tasks);
  return listTasksForDate(db, userId, date);
}

export async function getCurrentWeek(db: Db, userId: string, timezone: string, now = new Date()) {
  const plan = await getActivePlan(db, userId);
  if (!plan) return null;
  const weeks = (await listPlanWeeks(db, userId, plan.id)).map(toDraft);
  return weekForDate(weeks, studyDate(now, timezone));
}
