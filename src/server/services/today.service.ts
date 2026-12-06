import "server-only";
import { studyDate } from "@/lib/dates";
import { ensureDailyTasks } from "@/server/services/plan.service";
import type { Db } from "@/server/supabase-types";
import { getTask, setTaskStatus } from "@/server/repositories/daily-tasks.repository";

export async function getToday(db: Db, userId: string, timezone: string, dailyMinutes: number, now = new Date()) {
  const date = studyDate(now, timezone);
  const tasks = await ensureDailyTasks(db, userId, timezone, dailyMinutes, now);
  const plannedMinutes = tasks.reduce((sum, t) => sum + t.planned_minutes, 0);
  const doneMinutes = tasks.filter((t) => t.status === "done").reduce((sum, t) => sum + t.planned_minutes, 0);
  return { date, tasks, plannedMinutes, doneMinutes };
}

export async function updateTaskStatus(db: Db, userId: string, taskId: string, status: "pending" | "done" | "skipped") {
  if (!(await getTask(db, userId, taskId))) return false;
  await setTaskStatus(db, userId, taskId, status);
  return true;
}

/** Resolves an optional `?task=` query value to the learner's own task (or null). */
export async function findTask(db: Db, userId: string, taskParam: string | undefined) {
  if (!taskParam || !/^[0-9a-f-]{36}$/i.test(taskParam)) return null;
  return getTask(db, userId, taskParam);
}

/** Where a daily task is done in the app. */
export function taskHref(task: { id: string; skill: string; payload: unknown }): string {
  const p = (task.payload ?? {}) as Record<string, unknown>;
  switch (task.skill) {
    case "review":
      return `/vocabulary/review?task=${task.id}`;
    case "vocabulary":
      return `/vocabulary/learn?task=${task.id}`;
    case "grammar":
      return p.mode === "weekly_recap" ? `/grammar?task=${task.id}` : `/grammar/next?task=${task.id}`;
    case "reading":
      return `/reading?task=${task.id}`;
    case "listening":
      return p.source === "library" ? `/listening?task=${task.id}` : `/study/${task.id}`;
    case "writing":
      return `/writing/new?task=${task.id}`;
    default:
      return `/study/${task.id}`;
  }
}
