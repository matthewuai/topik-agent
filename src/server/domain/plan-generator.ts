// Rule-based study plan and daily-task generator (pure, no I/O).
// The AI Planner (week 4) may later adjust weekly targets; this generator always produces a
// usable plan without AI.
import { addDays, daysBetween } from "@/lib/dates";

export type Skill = "vocabulary" | "grammar" | "listening" | "reading" | "writing" | "review";
export type Phase = "foundation" | "topik1_consolidation" | "topik2_bridge" | "exam_prep";

export type WeekTargets = {
  new_words: number;
  grammar_points: number;
  reading_items: number;
  listening_items: number;
  writing_tasks: number;
  mock_tests?: number;
};

export type SyllabusWeek = {
  week_number: number;
  phase: string;
  theme_vi: string;
  targets: WeekTargets;
  focus_notes?: string | null;
};

export type StudyWeekDraft = {
  week_number: number;
  phase: string;
  start_date: string;
  theme: string;
  targets: WeekTargets;
  focus_notes: string | null;
};

export type DailyTaskDraft = {
  skill: Skill;
  title: string;
  planned_minutes: number;
  payload: Record<string, unknown>;
  sort_order: number;
};

/** Share of the daily minutes per skill, by phase. Each row sums to 1. */
export const PHASE_SPLIT: Record<Phase, Record<Skill, number>> = {
  foundation: { review: 0.2, vocabulary: 0.25, grammar: 0.25, reading: 0.15, listening: 0.1, writing: 0.05 },
  topik1_consolidation: { review: 0.2, vocabulary: 0.2, grammar: 0.2, reading: 0.2, listening: 0.15, writing: 0.05 },
  topik2_bridge: { review: 0.15, vocabulary: 0.15, grammar: 0.2, reading: 0.2, listening: 0.2, writing: 0.1 },
  exam_prep: { review: 0.15, vocabulary: 0.1, grammar: 0.1, reading: 0.25, listening: 0.25, writing: 0.15 },
};

const ORDER: Skill[] = ["review", "vocabulary", "grammar", "reading", "listening", "writing"];
const STUDY_DAYS_PER_WEEK = 6; // day 7 of each plan week is a light review + recap day

export function asPhase(value: string): Phase {
  return value in PHASE_SPLIT ? (value as Phase) : "foundation";
}

export function buildStudyWeeks(syllabus: SyllabusWeek[], startDate: string): StudyWeekDraft[] {
  return [...syllabus]
    .sort((a, b) => a.week_number - b.week_number)
    .map((w) => ({
      week_number: w.week_number,
      phase: w.phase,
      start_date: addDays(startDate, (w.week_number - 1) * 7),
      theme: w.theme_vi,
      targets: w.targets,
      focus_notes: w.focus_notes ?? null,
    }));
}

/**
 * Splits `total` minutes by `weights` in 5-minute blocks (largest-remainder method), keeping the
 * exact total. Every kept skill gets at least one block; if there are too few blocks, the
 * lowest-weight skills are dropped. Leftover minutes (total % 5) go to the largest block.
 */
export function splitMinutes(total: number, weights: Partial<Record<Skill, number>>): Partial<Record<Skill, number>> {
  let entries = ORDER.filter((s) => (weights[s] ?? 0) > 0).map((s) => ({ s, v: weights[s] ?? 0 }));
  const blocks = Math.floor(total / 5);
  if (entries.length === 0 || blocks <= 0) return {};
  if (entries.length > blocks) entries = [...entries].sort((a, b) => b.v - a.v).slice(0, blocks);
  const sum = entries.reduce((a, e) => a + e.v, 0);
  const free = blocks - entries.length;
  const shares = entries.map((e) => ({ ...e, exact: (free * e.v) / sum }));
  const alloc = shares.map((e) => ({ s: e.s, v: e.v, n: 1 + Math.floor(e.exact), rem: e.exact - Math.floor(e.exact) }));
  let left = blocks - alloc.reduce((a, e) => a + e.n, 0);
  for (const e of [...alloc].sort((a, b) => b.rem - a.rem || b.v - a.v)) {
    if (left <= 0) break;
    e.n += 1;
    left -= 1;
  }
  const out: Partial<Record<Skill, number>> = {};
  for (const e of alloc) out[e.s] = e.n * 5;
  const largest = alloc.reduce((a, b) => (b.n > a.n ? b : a)).s;
  out[largest] = (out[largest] ?? 0) + (total - blocks * 5);
  return out;
}

export type DayInput = {
  week: StudyWeekDraft;
  date: string;
  dailyMinutes: number;
  dueReviews: number;
  /** listening audio is in the app library (false until authorized audio is added) */
  hasListeningLibrary: boolean;
};

export function dayIndexInWeek(weekStart: string, date: string): number {
  const d = daysBetween(weekStart, date);
  if (d < 0 || d > 6) throw new Error(`date ${date} is outside the week starting ${weekStart}`);
  return d;
}

/** Tasks for one study day. Day 7 of a plan week is a lighter review + recap day. */
export function buildDailyTasks(input: DayInput): DailyTaskDraft[] {
  const { week, date, dailyMinutes, dueReviews, hasListeningLibrary } = input;
  const day = dayIndexInWeek(week.start_date, date);
  const t = week.targets;

  if (day === 6) {
    const minutes = splitMinutes(Math.max(30, Math.round(dailyMinutes / 2)), { review: 0.6, grammar: 0.4 });
    return [
      task("review", "Ôn tập thẻ từ vựng đến hạn", minutes.review, { mode: "srs", due: dueReviews }, 0),
      task("grammar", `Tổng kết tuần ${week.week_number}: ôn ngữ pháp đã học`, minutes.grammar, { mode: "weekly_recap" }, 1),
    ];
  }

  const phase = asPhase(week.phase);
  const weights: Partial<Record<Skill, number>> = { ...PHASE_SPLIT[phase] };
  const writingToday = t.writing_tasks > 0 && writingDays(t.writing_tasks).includes(day);
  if (!writingToday) delete weights.writing;
  if (dueReviews === 0 && week.week_number === 1 && day === 0) delete weights.review;
  const minutes = splitMinutes(dailyMinutes, weights);

  const perDay = (n: number) => Math.max(1, Math.round(n / STUDY_DAYS_PER_WEEK));
  const tasks: DailyTaskDraft[] = [];
  let i = 0;
  if (minutes.review) tasks.push(task("review", "Ôn tập thẻ đến hạn (FSRS)", minutes.review, { mode: "srs", due: dueReviews }, i++));
  if (minutes.vocabulary)
    tasks.push(task("vocabulary", `Học ${perDay(t.new_words)} từ mới`, minutes.vocabulary, { mode: "new", new_words: perDay(t.new_words) }, i++));
  if (minutes.grammar)
    tasks.push(task("grammar", "Học một điểm ngữ pháp mới", minutes.grammar, { mode: "lesson", grammar_points: day < t.grammar_points ? 1 : 0 }, i++));
  if (minutes.reading)
    tasks.push(task("reading", `Đọc hiểu: ${perDay(t.reading_items)} bài`, minutes.reading, { items: perDay(t.reading_items) }, i++));
  if (minutes.listening)
    tasks.push(
      task(
        "listening",
        hasListeningLibrary ? `Nghe: ${perDay(t.listening_items)} bài` : "Nghe tài liệu TOPIK của bạn (ngoài ứng dụng)",
        minutes.listening,
        { items: perDay(t.listening_items), source: hasListeningLibrary ? "library" : "external" },
        i++,
      ),
    );
  if (minutes.writing) tasks.push(task("writing", "Luyện viết", minutes.writing, { tasks: 1 }, i++));
  return tasks;
}

/** Spreads N writing tasks over study days 0–5 (e.g. 2 → days 1 and 4). */
export function writingDays(n: number): number[] {
  const k = Math.min(STUDY_DAYS_PER_WEEK, Math.max(0, n));
  return Array.from({ length: k }, (_, j) => Math.floor(((j + 0.5) * STUDY_DAYS_PER_WEEK) / k));
}

function task(skill: Skill, title: string, minutes: number | undefined, payload: Record<string, unknown>, sort: number): DailyTaskDraft {
  return { skill, title, planned_minutes: minutes ?? 5, payload, sort_order: sort };
}

/** Plan week (1-based) that contains `date`, clamped to the plan length; null before the start. */
export function weekForDate(weeks: StudyWeekDraft[], date: string): StudyWeekDraft | null {
  let found: StudyWeekDraft | null = null;
  for (const w of weeks) if (daysBetween(w.start_date, date) >= 0) found = w;
  if (!found) return null;
  return daysBetween(found.start_date, date) <= 6 ? found : null;
}
