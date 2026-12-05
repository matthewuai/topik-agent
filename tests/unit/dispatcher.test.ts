import { describe, expect, it } from "vitest";
import { localWeekday, planJobs, streak, type DispatchInput } from "@/server/domain/dispatcher";

const base: DispatchInput = {
  localDate: "2027-01-03",
  localHour: 10,
  weekday: 0,
  reminderHour: 19,
  tasksTotal: 5,
  tasksDone: 0,
  minutesToday: 0,
  dueCards: 0,
  pendingAiTasks: 0,
};
const kinds = (i: Partial<DispatchInput>) => planJobs({ ...base, ...i }).map((j) => ("type" in j ? j.type : j.kind));

describe("planJobs", () => {
  it("always ensures today's tasks", () => expect(kinds({})).toEqual(["ensure_daily_tasks"]));
  it("reminds at the reminder hour only if tasks are unfinished", () => {
    expect(kinds({ localHour: 19 })).toContain("daily_reminder");
    expect(kinds({ localHour: 19, tasksDone: 5 })).not.toContain("daily_reminder");
  });
  it("review-due at noon, streak risk at 21h, AI tasks at 9h", () => {
    expect(kinds({ localHour: 12, dueCards: 3 })).toContain("review_due");
    expect(kinds({ localHour: 12 })).not.toContain("review_due");
    expect(kinds({ localHour: 21 })).toContain("streak_risk");
    expect(kinds({ localHour: 21, minutesToday: 5 })).not.toContain("streak_risk");
    expect(kinds({ localHour: 9, pendingAiTasks: 1 })).toContain("ai_task_ready");
  });
  it("weekly review on Sunday 20h covering Monday–Sunday", () => {
    const j = planJobs({ ...base, localHour: 20 }).find((x) => x.kind === "weekly_review");
    expect(j).toEqual({ kind: "weekly_review", key: "weekly:2026-12-28", weekStart: "2026-12-28" });
    expect(kinds({ localHour: 20, weekday: 1 })).not.toContain("weekly_review");
  });
  it("dedupe keys are per local date", () => {
    expect(planJobs({ ...base, localHour: 19 }).map((j) => j.key)).toContain("daily_reminder:2027-01-03");
  });
});

describe("helpers", () => {
  it("weekday in the learner's TZ", () => {
    // 2027-01-02T20:00Z is Saturday in UTC but Sunday 03:00 in Hanoi
    expect(localWeekday(new Date("2027-01-02T20:00:00Z"), "Asia/Ho_Chi_Minh")).toBe(0);
    expect(localWeekday(new Date("2027-01-02T20:00:00Z"), "UTC")).toBe(6);
  });
  it("streak counts back from today or yesterday", () => {
    expect(streak(new Set(["2027-01-01", "2027-01-02", "2027-01-03"]), "2027-01-03")).toBe(3);
    expect(streak(new Set(["2027-01-01", "2027-01-02"]), "2027-01-03")).toBe(2);
    expect(streak(new Set(["2027-01-01"]), "2027-01-03")).toBe(0);
  });
});
