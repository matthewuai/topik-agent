// Hourly dispatcher decisions (pure). Given a learner's local time and state, returns the
// idempotent jobs to run. The cron route executes them; dedupe keys make re-runs harmless.
import { addDays } from "@/lib/dates";

export type DispatchInput = {
  localDate: string; // YYYY-MM-DD in the learner's TZ
  localHour: number; // 0–23
  weekday: number; // 0 = Sunday … 6 = Saturday (learner's TZ)
  reminderHour: number; // from profiles.reminder_time
  tasksTotal: number;
  tasksDone: number;
  minutesToday: number;
  dueCards: number;
  pendingAiTasks: number;
};

export type Job =
  | { kind: "ensure_daily_tasks"; key: string }
  | { kind: "notify"; type: "daily_reminder" | "review_due" | "streak_risk" | "ai_task_ready"; key: string }
  | { kind: "weekly_review"; key: string; weekStart: string }
  | { kind: "daily_snapshot"; key: string };

export function planJobs(i: DispatchInput): Job[] {
  const jobs: Job[] = [{ kind: "ensure_daily_tasks", key: `daily_plan:${i.localDate}` }];
  const unfinished = i.tasksTotal === 0 || i.tasksDone < i.tasksTotal;
  if (i.localHour === i.reminderHour && unfinished) jobs.push({ kind: "notify", type: "daily_reminder", key: `daily_reminder:${i.localDate}` });
  if (i.localHour === 12 && i.dueCards > 0) jobs.push({ kind: "notify", type: "review_due", key: `review_due:${i.localDate}` });
  if (i.localHour === 21 && i.minutesToday === 0) jobs.push({ kind: "notify", type: "streak_risk", key: `streak_risk:${i.localDate}` });
  if (i.localHour === 9 && i.pendingAiTasks > 0) jobs.push({ kind: "notify", type: "ai_task_ready", key: `ai_task_ready:${i.localDate}` });
  if (i.localHour === 23) jobs.push({ kind: "daily_snapshot", key: `snapshot:${i.localDate}` });
  if (i.weekday === 0 && i.localHour === 20) {
    const weekStart = addDays(i.localDate, -6);
    jobs.push({ kind: "weekly_review", key: `weekly:${weekStart}`, weekStart });
  }
  return jobs;
}

/** Weekday (0 = Sunday) of `instant` in `timeZone`. */
export function localWeekday(instant: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(instant);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

/** Consecutive study days ending today (or yesterday if nothing yet today). `days` = dates with minutes > 0. */
export function streak(days: Set<string>, today: string): number {
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
