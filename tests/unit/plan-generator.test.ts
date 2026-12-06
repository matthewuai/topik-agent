import { describe, expect, it } from "vitest";
import {
  buildDailyTasks,
  buildStudyWeeks,
  PHASE_SPLIT,
  splitMinutes,
  weekForDate,
  writingDays,
  type SyllabusWeek,
} from "@/server/domain/plan-generator";

const targets = { new_words: 100, grammar_points: 5, reading_items: 15, listening_items: 15, writing_tasks: 2 };
const syllabus: SyllabusWeek[] = [1, 2, 3].map((n) => ({ week_number: n, phase: "foundation", theme_vi: `W${n}`, targets }));

describe("buildStudyWeeks", () => {
  it("lays weeks 7 days apart from the start date", () => {
    const weeks = buildStudyWeeks([...syllabus].reverse(), "2027-01-04");
    expect(weeks.map((w) => w.start_date)).toEqual(["2027-01-04", "2027-01-11", "2027-01-18"]);
  });
});

describe("splitMinutes", () => {
  it("keeps the exact total in 5-minute blocks", () => {
    for (const total of [30, 60, 90, 120, 135, 200]) {
      const m = splitMinutes(total, PHASE_SPLIT.foundation);
      expect(Object.values(m).reduce((a, b) => a + (b ?? 0), 0)).toBe(total);
      Object.values(m).forEach((v) => expect(v).toBeGreaterThanOrEqual(5));
    }
  });
  it("phase splits sum to 1", () => {
    for (const split of Object.values(PHASE_SPLIT)) {
      expect(Object.values(split).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    }
  });
});

describe("writingDays", () => {
  it("spreads tasks over the 6 study days", () => {
    expect(writingDays(2)).toEqual([1, 4]);
    expect(writingDays(3)).toEqual([1, 3, 5]);
    expect(writingDays(0)).toEqual([]);
    expect(writingDays(9)).toHaveLength(6);
  });
});

describe("buildDailyTasks", () => {
  const weeks = buildStudyWeeks(syllabus, "2027-01-04");
  const week = weeks[0]!;

  it("fills the day's minutes on a study day", () => {
    const tasks = buildDailyTasks({ week, date: "2027-01-05", dailyMinutes: 120, dueReviews: 10, hasListeningLibrary: false });
    expect(tasks.reduce((a, t) => a + t.planned_minutes, 0)).toBe(120);
    expect(tasks.map((t) => t.skill)).toContain("writing"); // day 1 is a writing day
    expect(tasks.find((t) => t.skill === "listening")?.payload.source).toBe("external");
    expect(new Set(tasks.map((t) => t.sort_order)).size).toBe(tasks.length);
  });

  it("skips writing on non-writing days and review on the very first day", () => {
    const tasks = buildDailyTasks({ week, date: "2027-01-04", dailyMinutes: 120, dueReviews: 0, hasListeningLibrary: true });
    expect(tasks.map((t) => t.skill)).not.toContain("writing");
    expect(tasks.map((t) => t.skill)).not.toContain("review");
    expect(tasks.find((t) => t.skill === "listening")?.payload.source).toBe("library");
  });

  it("day 7 is a light review day", () => {
    const tasks = buildDailyTasks({ week, date: "2027-01-10", dailyMinutes: 120, dueReviews: 5, hasListeningLibrary: false });
    expect(tasks.map((t) => t.skill)).toEqual(["review", "grammar"]);
    expect(tasks.reduce((a, t) => a + t.planned_minutes, 0)).toBe(60);
  });

  it("rejects dates outside the week", () => {
    expect(() => buildDailyTasks({ week, date: "2027-01-11", dailyMinutes: 60, dueReviews: 0, hasListeningLibrary: false })).toThrow();
  });
});

describe("weekForDate", () => {
  const weeks = buildStudyWeeks(syllabus, "2027-01-04");
  it("finds the containing week or null", () => {
    expect(weekForDate(weeks, "2027-01-03")).toBeNull();
    expect(weekForDate(weeks, "2027-01-12")?.week_number).toBe(2);
    expect(weekForDate(weeks, "2027-01-25")).toBeNull();
  });
});
