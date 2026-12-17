import "server-only";
import { studyDate } from "@/lib/dates";
import {
  badges,
  dailyIndex,
  heatmap,
  journey,
  levelInfo,
  streaks,
  summarize,
  type DayActivity,
} from "@/server/domain/motivation";
import type { Db } from "@/server/supabase-types";
import type { Profile } from "@/server/repositories/profile.repository";
import { getActiveGoal } from "@/server/repositories/profile.repository";
import { getActivePlan, getSyllabusWeek } from "@/server/repositories/plan.repository";
import { countKnownCards } from "@/server/repositories/progress.repository";
import { getVocabularyNth, levelsUpTo } from "@/server/repositories/content.repository";
import { listActivitySince } from "@/server/repositories/stats.repository";

/** All-time activity bucketed into the learner's study days. */
async function activityByDay(db: Db, profile: Profile, today: string) {
  const sinceIso = profile.created_at;
  const sinceDate = studyDate(new Date(sinceIso), profile.timezone);
  const raw = await listActivitySince(db, profile.id, sinceIso, sinceDate);
  const days = new Map<string, DayActivity>();
  const at = (date: string) => {
    let d = days.get(date);
    if (!d) {
      d = { date, minutes: 0, reviews: 0, attempts: 0, correct: 0, tasksDone: 0 };
      days.set(date, d);
    }
    return d;
  };
  const tz = profile.timezone;
  for (const s of raw.sessions) at(studyDate(new Date(s.started_at), tz)).minutes += s.active_seconds / 60;
  for (const r of raw.reviews) at(studyDate(new Date(r.reviewed_at), tz)).reviews++;
  for (const a of raw.attempts) {
    const d = at(studyDate(new Date(a.created_at), tz));
    d.attempts++;
    if (a.is_correct) d.correct++;
  }
  for (const t of raw.tasks) if (t.task_date <= today) at(t.task_date).tasksDone++;
  return { days, mocksTaken: raw.mocksTaken };
}

/** Streak, XP/level, badges, heatmap and journey for the Today and Progress pages. */
export async function getMotivation(db: Db, profile: Profile, now = new Date()) {
  const today = studyDate(now, profile.timezone);
  const [{ days, mocksTaken }, known, plan, goal] = await Promise.all([
    activityByDay(db, profile, today),
    countKnownCards(db, profile.id),
    getActivePlan(db, profile.id),
    getActiveGoal(db, profile.id),
  ]);
  const goalMinutes = profile.daily_minutes;
  const totals = summarize(days.values(), goalMinutes);
  const activeDates = [...days.values()].filter((d) => d.minutes >= 1 || d.reviews || d.attempts || d.tasksDone).map((d) => d.date);
  const streak = streaks(activeDates, today);
  const todayActivity = days.get(today) ?? { date: today, minutes: 0, reviews: 0, attempts: 0, correct: 0, tasksDone: 0 };
  const trip = plan ? journey(plan.start_date, today, plan.weeks, goal?.exam_date ?? null) : null;
  const syllabus = trip ? await getSyllabusWeek(db, trip.week) : null;
  return {
    today,
    todayMinutes: Math.round(todayActivity.minutes),
    goalMinutes,
    streak,
    level: levelInfo(totals.xp),
    totals: { ...totals, wordsKnown: known.words, grammarKnown: known.grammar, mocksTaken },
    badges: badges({
      activeDays: totals.activeDays,
      bestStreak: streak.best,
      minutes: totals.minutes,
      reviews: totals.reviews,
      correct: totals.correct,
      tasksDone: totals.tasksDone,
      wordsKnown: known.words,
      mocksTaken,
    }),
    heatmap: heatmap(days, today, goalMinutes),
    journey: trip,
    syllabus,
  };
}

export type Motivation = Awaited<ReturnType<typeof getMotivation>>;

/** One published word per day at or below the learner's level; the same for the whole day. */
export async function getWordOfDay(db: Db, profile: Profile, now = new Date()) {
  const today = studyDate(now, profile.timezone);
  return getVocabularyNth(db, levelsUpTo(profile.current_level), (count) => dailyIndex(today, count));
}
