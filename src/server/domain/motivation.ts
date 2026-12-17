// Motivation layer (ADR-0025): streaks, XP + levels, badges, study heatmap,
// 36-week journey and word of the day. Pure functions only: everything is
// derived from activity the app already records, so nothing new is stored.

import { addDays, daysBetween } from "@/lib/dates";

/** What the learner did on one study day (dates are YYYY-MM-DD in the learner's TZ). */
export type DayActivity = {
  date: string;
  minutes: number;
  reviews: number;
  attempts: number;
  correct: number;
  tasksDone: number;
};

export const XP_RULES = {
  perMinute: 1,
  perReview: 2,
  perAttempt: 1,
  perCorrect: 4, // on top of perAttempt, so a correct answer is worth 5
  perTask: 10,
  dailyGoalBonus: 20,
} as const;

export function isActive(day: DayActivity): boolean {
  return day.minutes >= 1 || day.reviews > 0 || day.attempts > 0 || day.tasksDone > 0;
}

export function dayXp(day: DayActivity, dailyGoalMinutes: number): number {
  const base =
    Math.floor(day.minutes) * XP_RULES.perMinute +
    day.reviews * XP_RULES.perReview +
    day.attempts * XP_RULES.perAttempt +
    day.correct * XP_RULES.perCorrect +
    day.tasksDone * XP_RULES.perTask;
  const bonus = dailyGoalMinutes > 0 && day.minutes >= dailyGoalMinutes ? XP_RULES.dailyGoalBonus : 0;
  return base + bonus;
}

/** XP needed to reach `level` (level 1 = 0). Grows quadratically: 0, 100, 300, 600, 1000… */
export function xpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level));
  return 50 * n * (n - 1);
}

export const RANKS = [
  { id: "sprout", ko: "새싹", minLevel: 1 },
  { id: "student", ko: "학생", minLevel: 5 },
  { id: "studious", ko: "열공생", minLevel: 10 },
  { id: "senior", ko: "선배", minLevel: 15 },
  { id: "expert", ko: "고수", minLevel: 20 },
  { id: "master", ko: "달인", minLevel: 30 },
] as const;
export type RankId = (typeof RANKS)[number]["id"];

export type LevelInfo = {
  xp: number;
  level: number;
  levelStartXp: number;
  nextLevelXp: number;
  /** 0–1 progress inside the current level. */
  progress: number;
  rank: { id: RankId; ko: string };
};

export function levelInfo(xp: number): LevelInfo {
  const total = Math.max(0, Math.floor(xp));
  // Solve 50 n (n-1) <= xp for the largest n.
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + total / 12.5)) / 2));
  while (xpForLevel(level + 1) <= total) level++;
  while (level > 1 && xpForLevel(level) > total) level--;
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  let rank: (typeof RANKS)[number] = RANKS[0];
  for (const r of RANKS) if (level >= r.minLevel) rank = r;
  return {
    xp: total,
    level,
    levelStartXp,
    nextLevelXp,
    progress: (total - levelStartXp) / (nextLevelXp - levelStartXp),
    rank: { id: rank.id, ko: rank.ko },
  };
}

/** Current streak (counting today if active, else up to yesterday) and best streak ever. */
export function streaks(activeDates: Iterable<string>, today: string): { current: number; best: number; activeToday: boolean } {
  const set = new Set(activeDates);
  const activeToday = set.has(today);
  let current = 0;
  let d = activeToday ? today : addDays(today, -1);
  while (set.has(d)) {
    current++;
    d = addDays(d, -1);
  }
  let best = 0;
  for (const date of set) {
    if (set.has(addDays(date, -1))) continue; // not the start of a run
    let n = 0;
    let x = date;
    while (set.has(x)) {
      n++;
      x = addDays(x, 1);
    }
    best = Math.max(best, n);
  }
  return { current, best: Math.max(best, current), activeToday };
}

export type HeatCell = { date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4; future: boolean };

/**
 * Calendar heatmap: `weeks` columns of Monday→Sunday, the last column holding `today`.
 * Level is relative to the daily goal: 1 = any activity, 2 ≥ 25 %, 3 ≥ 60 %, 4 ≥ 100 %.
 */
export function heatmap(days: Map<string, DayActivity>, today: string, dailyGoalMinutes: number, weeks = 26): HeatCell[][] {
  const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const start = addDays(today, -dow - (weeks - 1) * 7);
  const goal = Math.max(1, dailyGoalMinutes);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, w * 7 + i);
      const a = days.get(date);
      const minutes = Math.round(a?.minutes ?? 0);
      let level: HeatCell["level"] = 0;
      if (a && isActive(a)) {
        const r = a.minutes / goal;
        level = r >= 1 ? 4 : r >= 0.6 ? 3 : r >= 0.25 ? 2 : 1;
      }
      return { date, minutes, level, future: date > today };
    }),
  );
}

export type BadgeTotals = {
  activeDays: number;
  bestStreak: number;
  minutes: number;
  reviews: number;
  correct: number;
  tasksDone: number;
  wordsKnown: number;
  mocksTaken: number;
};

export const BADGES = [
  { id: "first_step", metric: "activeDays", target: 1 },
  { id: "streak_3", metric: "bestStreak", target: 3 },
  { id: "streak_7", metric: "bestStreak", target: 7 },
  { id: "streak_30", metric: "bestStreak", target: 30 },
  { id: "streak_100", metric: "bestStreak", target: 100 },
  { id: "hours_10", metric: "minutes", target: 600 },
  { id: "hours_100", metric: "minutes", target: 6000 },
  { id: "reviews_100", metric: "reviews", target: 100 },
  { id: "reviews_1000", metric: "reviews", target: 1000 },
  { id: "correct_100", metric: "correct", target: 100 },
  { id: "tasks_50", metric: "tasksDone", target: 50 },
  { id: "words_500", metric: "wordsKnown", target: 500 },
  { id: "words_2000", metric: "wordsKnown", target: 2000 },
  { id: "first_mock", metric: "mocksTaken", target: 1 },
] as const satisfies readonly { id: string; metric: keyof BadgeTotals; target: number }[];
export type BadgeId = (typeof BADGES)[number]["id"];

export type BadgeState = { id: BadgeId; earned: boolean; value: number; target: number };

export function badges(totals: BadgeTotals): BadgeState[] {
  return BADGES.map((b) => {
    const value = Math.max(0, Math.floor(totals[b.metric]));
    return { id: b.id, earned: value >= b.target, value: Math.min(value, b.target), target: b.target };
  });
}

export type Journey = {
  week: number; // 1-based, clamped to [1, totalWeeks]
  totalWeeks: number;
  started: boolean;
  finished: boolean;
  progress: number; // 0–1 through the plan by days
  daysToExam: number | null;
};

export function journey(startDate: string, today: string, totalWeeks: number, examDate: string | null): Journey {
  const elapsed = daysBetween(startDate, today);
  const totalDays = totalWeeks * 7;
  const week = Math.min(totalWeeks, Math.max(1, Math.floor(elapsed / 7) + 1));
  const daysToExam = examDate ? daysBetween(today, examDate) : null;
  return {
    week,
    totalWeeks,
    started: elapsed >= 0,
    finished: elapsed >= totalDays,
    progress: Math.min(1, Math.max(0, elapsed / totalDays)),
    daysToExam: daysToExam != null && daysToExam >= 0 ? daysToExam : null,
  };
}

/** Stable index for "word of the day": same date → same word, spread evenly over the list. */
export function dailyIndex(date: string, count: number): number {
  if (count <= 0) return 0;
  let h = 2166136261;
  for (const ch of date) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % count;
}

/** Sums every day into all-time totals and XP. */
export function summarize(days: Iterable<DayActivity>, dailyGoalMinutes: number) {
  const totals = { xp: 0, minutes: 0, reviews: 0, correct: 0, attempts: 0, tasksDone: 0, activeDays: 0 };
  for (const d of days) {
    totals.xp += dayXp(d, dailyGoalMinutes);
    totals.minutes += d.minutes;
    totals.reviews += d.reviews;
    totals.correct += d.correct;
    totals.attempts += d.attempts;
    totals.tasksDone += d.tasksDone;
    if (isActive(d)) totals.activeDays++;
  }
  totals.minutes = Math.round(totals.minutes);
  return totals;
}
