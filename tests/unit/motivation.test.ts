import { describe, expect, it } from "vitest";
import {
  badges,
  dailyIndex,
  dayXp,
  heatmap,
  isActive,
  journey,
  levelInfo,
  streaks,
  summarize,
  xpForLevel,
  type DayActivity,
} from "@/server/domain/motivation";

const day = (date: string, p: Partial<DayActivity> = {}): DayActivity => ({
  date,
  minutes: 0,
  reviews: 0,
  attempts: 0,
  correct: 0,
  tasksDone: 0,
  ...p,
});

describe("XP", () => {
  it("counts minutes, reviews, answers, tasks and the daily-goal bonus", () => {
    expect(dayXp(day("2027-01-01"), 120)).toBe(0);
    expect(dayXp(day("2027-01-01", { minutes: 30.7, reviews: 10, attempts: 4, correct: 3, tasksDone: 2 }), 120)).toBe(30 + 20 + 4 + 12 + 20);
    expect(dayXp(day("2027-01-01", { minutes: 120 }), 120)).toBe(140);
  });
  it("activity means any study signal", () => {
    expect(isActive(day("2027-01-01"))).toBe(false);
    expect(isActive(day("2027-01-01", { reviews: 1 }))).toBe(true);
    expect(isActive(day("2027-01-01", { minutes: 0.5 }))).toBe(false);
  });
});

describe("levels", () => {
  it("thresholds grow 0, 100, 300, 600", () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
  });
  it("maps XP to level, progress and rank", () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, progress: 0, rank: { id: "sprout" } });
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(450)).toMatchObject({ level: 3, levelStartXp: 300, nextLevelXp: 600, progress: 0.5 });
    expect(levelInfo(xpForLevel(5)).rank.id).toBe("student");
    expect(levelInfo(xpForLevel(30) + 1).rank.id).toBe("master");
  });
  it("is consistent for many XP values", () => {
    for (let xp = 0; xp < 200_000; xp += 777) {
      const l = levelInfo(xp);
      expect(l.levelStartXp).toBeLessThanOrEqual(xp);
      expect(l.nextLevelXp).toBeGreaterThan(xp);
    }
  });
});

describe("streaks", () => {
  it("counts today, or up to yesterday when today is not done yet", () => {
    expect(streaks(["2027-01-03", "2027-01-04", "2027-01-05"], "2027-01-05")).toEqual({ current: 3, best: 3, activeToday: true });
    expect(streaks(["2027-01-03", "2027-01-04"], "2027-01-05")).toEqual({ current: 2, best: 2, activeToday: false });
    expect(streaks(["2027-01-03"], "2027-01-05").current).toBe(0);
  });
  it("finds the best run across gaps and month ends", () => {
    const d = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-10"];
    expect(streaks(d, "2027-01-10")).toEqual({ current: 1, best: 5, activeToday: true });
  });
});

describe("heatmap", () => {
  it("ends on the week holding today, Monday first, with goal-relative levels", () => {
    // 2027-01-06 is a Wednesday.
    const days = new Map([
      ["2027-01-04", day("2027-01-04", { minutes: 120 })],
      ["2027-01-05", day("2027-01-05", { minutes: 40 })],
      ["2027-01-06", day("2027-01-06", { reviews: 3 })],
    ]);
    const grid = heatmap(days, "2027-01-06", 120, 4);
    expect(grid).toHaveLength(4);
    const last = grid[3]!;
    expect(last[0]).toMatchObject({ date: "2027-01-04", level: 4 });
    expect(last[1]).toMatchObject({ date: "2027-01-05", level: 2 });
    expect(last[2]).toMatchObject({ date: "2027-01-06", level: 1, future: false });
    expect(last[3]).toMatchObject({ date: "2027-01-07", level: 0, future: true });
    expect(grid[0]![0]!.date).toBe("2026-12-14");
  });
});

describe("badges", () => {
  it("marks earned badges and caps progress", () => {
    const b = badges({ activeDays: 3, bestStreak: 7, minutes: 300, reviews: 2000, correct: 0, tasksDone: 0, wordsKnown: 0, mocksTaken: 0 });
    const by = Object.fromEntries(b.map((x) => [x.id, x]));
    expect(by.first_step?.earned).toBe(true);
    expect(by.streak_7?.earned).toBe(true);
    expect(by.streak_30).toMatchObject({ earned: false, value: 7, target: 30 });
    expect(by.reviews_1000).toMatchObject({ earned: true, value: 1000 });
    expect(by.hours_10).toMatchObject({ earned: false, value: 300 });
  });
});

describe("journey", () => {
  it("tracks the plan week and exam countdown", () => {
    expect(journey("2027-01-01", "2027-01-01", 36, "2027-09-01")).toMatchObject({ week: 1, started: true, finished: false, progress: 0, daysToExam: 243 });
    expect(journey("2027-01-01", "2027-01-15", 36, null)).toMatchObject({ week: 3, daysToExam: null });
    expect(journey("2027-01-01", "2026-12-20", 36, null)).toMatchObject({ week: 1, started: false, progress: 0 });
    expect(journey("2027-01-01", "2028-01-01", 36, "2027-09-01")).toMatchObject({ week: 36, finished: true, progress: 1, daysToExam: null });
  });
});

describe("dailyIndex / summarize", () => {
  it("is stable per date and in range", () => {
    expect(dailyIndex("2027-01-01", 1950)).toBe(dailyIndex("2027-01-01", 1950));
    expect(dailyIndex("2027-01-01", 1950)).not.toBe(dailyIndex("2027-01-02", 1950));
    for (let i = 0; i < 50; i++) {
      const idx = dailyIndex(`2027-02-${String((i % 28) + 1).padStart(2, "0")}`, 7);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(7);
    }
    expect(dailyIndex("2027-01-01", 0)).toBe(0);
  });
  it("sums totals and XP", () => {
    const s = summarize([day("2027-01-01", { minutes: 10, reviews: 5 }), day("2027-01-02")], 120);
    expect(s).toMatchObject({ xp: 20, minutes: 10, reviews: 5, activeDays: 1 });
  });
});
