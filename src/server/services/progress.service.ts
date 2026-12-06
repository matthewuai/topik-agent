import "server-only";
import { addDays, studyDate } from "@/lib/dates";
import { streak } from "@/server/domain/dispatcher";
import { scaledTotal } from "@/server/domain/topik-scoring";
import type { Db } from "@/server/supabase-types";
import { listAttempts } from "@/server/repositories/mock.repository";
import { listSessionsSince } from "@/server/repositories/sessions.repository";
import { countKnownCards, upsertSnapshot, listSnapshots } from "@/server/repositories/progress.repository";
import { listAttemptsSince, countReviewsSince, listTasksBetween } from "@/server/repositories/stats.repository";

const SKILLS = ["vocabulary", "grammar", "listening", "reading", "writing", "review"] as const;
type SkillMap = Record<(typeof SKILLS)[number], number>;
const zero = (): SkillMap => ({ vocabulary: 0, grammar: 0, listening: 0, reading: 0, writing: 0, review: 0 });

/** Aggregates the learner's last `days` days (TZ-aware) for the dashboard and snapshots. */
export async function progressStats(db: Db, userId: string, timezone: string, days = 7, now = new Date()) {
  const today = studyDate(now, timezone);
  const from = addDays(today, -(days - 1));
  const since = new Date(now.getTime() - 60 * 86_400_000).toISOString();
  const [sessions, attempts, reviews, tasks, known, mocks] = await Promise.all([
    listSessionsSince(db, userId, since),
    listAttemptsSince(db, userId, `${from}T00:00:00Z`),
    countReviewsSince(db, userId, `${from}T00:00:00Z`),
    listTasksBetween(db, userId, from, today),
    countKnownCards(db, userId),
    listAttempts(db, userId, 5),
  ]);

  const minutes = zero();
  const perDay = new Map<string, number>();
  for (const s of sessions) {
    const d = studyDate(new Date(s.started_at), timezone);
    perDay.set(d, (perDay.get(d) ?? 0) + s.active_seconds / 60);
    if (d >= from) minutes[s.skill as keyof SkillMap] += s.active_seconds / 60;
  }
  for (const k of SKILLS) minutes[k] = Math.round(minutes[k]);

  const acc: Partial<Record<string, number>> = {};
  const counts = new Map<string, { n: number; ok: number }>();
  for (const a of attempts) {
    const c = counts.get(a.skill) ?? { n: 0, ok: 0 };
    counts.set(a.skill, { n: c.n + 1, ok: c.ok + (a.is_correct ? 1 : 0) });
  }
  for (const [k, v] of counts) acc[k] = v.n ? Math.round((v.ok / v.n) * 100) / 100 : undefined;

  const daily = Array.from({ length: days }, (_, i) => {
    const d = addDays(from, i);
    return { date: d, minutes: Math.round(perDay.get(d) ?? 0) };
  });
  const lastGraded = mocks.find((m) => m.score_total != null);
  return {
    from,
    today,
    minutesBySkill: minutes,
    totalMinutes: Object.values(minutes).reduce((a, b) => a + b, 0),
    accuracyBySkill: acc,
    daily,
    reviews,
    tasksDone: tasks.filter((t) => t.status === "done").length,
    tasksTotal: tasks.length,
    wordsKnown: known.words,
    grammarKnown: known.grammar,
    streakDays: streak(new Set([...perDay.entries()].filter(([, m]) => m > 0).map(([d]) => d)), today),
    latestMock: lastGraded
      ? {
          total: Number(lastGraded.score_total),
          format: (lastGraded.mock_tests as { format?: string } | null)?.format ?? "ibt",
          level: lastGraded.estimated_level,
        }
      : null,
  };
}

export type ProgressStats = Awaited<ReturnType<typeof progressStats>>;

export async function writeSnapshot(admin: Db, userId: string, period: "day" | "week", periodStart: string, s: ProgressStats, extra?: { summary_vi?: string; agent_run_id?: string }) {
  await upsertSnapshot(admin, {
    user_id: userId,
    period,
    period_start: periodStart,
    minutes_by_skill: s.minutesBySkill,
    accuracy_by_skill: s.accuracyBySkill,
    words_known: s.wordsKnown,
    grammar_known: s.grammarKnown,
    streak_days: s.streakDays,
    predicted_score: s.latestMock ? { total: s.latestMock.total, format: s.latestMock.format, basis: "latest_mock" } : null,
    summary_vi: extra?.summary_vi ?? null,
    agent_run_id: extra?.agent_run_id ?? null,
  });
}

export { listSnapshots, scaledTotal };
