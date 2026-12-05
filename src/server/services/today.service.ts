import "server-only";
import { studyDate } from "@/lib/dates";
import type { Db } from "@/server/supabase-types";
import { listTasksForDate } from "@/server/repositories/daily-tasks.repository";

export async function getToday(db: Db, userId: string, timezone: string, now = new Date()) {
  const date = studyDate(now, timezone);
  const tasks = await listTasksForDate(db, userId, date);
  const plannedMinutes = tasks.reduce((sum, t) => sum + t.planned_minutes, 0);
  const doneMinutes = tasks.filter((t) => t.status === "done").reduce((sum, t) => sum + t.planned_minutes, 0);
  return { date, tasks, plannedMinutes, doneMinutes };
}
