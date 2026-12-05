import "server-only";
import { localHour, studyDate } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { localWeekday, planJobs, type Job } from "@/server/domain/dispatcher";
import { countPendingManualRuns } from "@/server/repositories/agent-runs.repository";
import { listOnboardedProfiles, type Profile } from "@/server/repositories/profile.repository";
import { countDueCards } from "@/server/repositories/srs.repository";
import { requestAgentTask } from "@/server/services/ai-requests.service";
import { startJob } from "@/server/services/ai-start.service";
import { notify } from "@/server/services/notification.service";
import { ensureDailyTasks } from "@/server/services/plan.service";
import { progressStats, writeSnapshot } from "@/server/services/progress.service";

export type DispatchSummary = { users: number; jobs: number; failed: number };

/**
 * Hourly fan-out. Runs with the service-role client but every query filters by user_id.
 * Each job is idempotent (dedupe/idempotency keys), so a repeated or overlapping run is harmless.
 */
export async function dispatchAll(now = new Date()): Promise<DispatchSummary> {
  const admin = createAdminClient();
  const profiles = await listOnboardedProfiles(admin);
  const summary: DispatchSummary = { users: profiles.length, jobs: 0, failed: 0 };
  for (const p of profiles) {
    try {
      const jobs = await jobsFor(admin, p, now);
      for (const job of jobs) {
        try {
          await runJob(admin, p, job, now);
          summary.jobs++;
        } catch (e) {
          summary.failed++;
          console.error("cron job failed", { user: p.id, job: job.kind, error: (e as Error).message });
        }
      }
    } catch (e) {
      summary.failed++;
      console.error("cron user failed", { user: p.id, error: (e as Error).message });
    }
  }
  return summary;
}

type Admin = ReturnType<typeof createAdminClient>;

async function jobsFor(admin: Admin, p: Profile, now: Date): Promise<Job[]> {
  const tasks = await ensureDailyTasks(admin, p.id, p.timezone, p.daily_minutes, now);
  const stats = await progressStats(admin, p.id, p.timezone, 1, now);
  const [due, pending] = await Promise.all([countDueCards(admin, p.id, now), countPendingManualRuns(admin, p.id)]);
  return planJobs({
    localDate: studyDate(now, p.timezone),
    localHour: localHour(now, p.timezone),
    weekday: localWeekday(now, p.timezone),
    reminderHour: Number(p.reminder_time.slice(0, 2)),
    tasksTotal: tasks.length,
    tasksDone: tasks.filter((t) => t.status === "done").length,
    minutesToday: stats.totalMinutes,
    dueCards: due,
    pendingAiTasks: pending,
  });
}

async function runJob(admin: Admin, p: Profile, job: Job, now: Date): Promise<void> {
  switch (job.kind) {
    case "ensure_daily_tasks":
      return; // done while planning (idempotent)
    case "notify":
      await notify(p.id, job.type, job.key);
      return;
    case "daily_snapshot": {
      const s = await progressStats(admin, p.id, p.timezone, 1, now);
      await writeSnapshot(admin, p.id, "day", s.today, s);
      return;
    }
    case "weekly_review": {
      const s = await progressStats(admin, p.id, p.timezone, 7, now);
      await writeSnapshot(admin, p.id, "week", job.weekStart, s);
      const report = await startJob(
        p.id,
        "progress.weekly_report",
        {
          weekStart: job.weekStart,
          dailyTargetMinutes: p.daily_minutes,
          totalMinutes: s.totalMinutes,
          minutesBySkill: s.minutesBySkill,
          accuracyBySkill: Object.fromEntries(Object.entries(s.accuracyBySkill).filter(([, v]) => v != null)),
          reviews: s.reviews.total,
          tasksDone: s.tasksDone,
          tasksTotal: s.tasksTotal,
          streakDays: s.streakDays,
          wordsKnown: s.wordsKnown,
          grammarKnown: s.grammarKnown,
          latestMock: s.latestMock,
        },
        job.key,
      );
      if (!report.ok) throw new Error(`weekly report: ${report.error}`);
      // Only on the first run for this week: also queue next week's plan adjustment.
      if (report.run.created_at >= new Date(now.getTime() - 60 * 60_000).toISOString()) {
        await requestAgentTask(admin, p.id, p, { task: "planner.adjust_week" }, now);
      }
      await notify(p.id, "weekly_report", job.key, { link: `/ai/${report.run.id}` });
      return;
    }
  }
}


