import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { validateAgentOutput } = await import("@/server/agents/core/validate-output");
const { renderPrompt } = await import("@/server/agents/core/prompt-loader");
const { progressWeeklyAgent } = await import("@/server/agents/progress/agent");

const input = {
  weekStart: "2026-12-07",
  dailyTargetMinutes: 120,
  totalMinutes: 612.4,
  minutesBySkill: { vocabulary: 150, grammar: 120, listening: 90, reading: 140, writing: 60, review: 52 },
  accuracyBySkill: { reading: 0.7, listening: 0.55 },
  reviews: 320,
  tasksDone: 30,
  tasksTotal: 35,
  streakDays: 6,
  wordsKnown: 210,
  grammarKnown: 14,
  latestMock: null,
};
const valid = {
  totalMinutes: 612,
  summary_vi: "Tuần này bạn học 612 phút, đạt khoảng 73% mục tiêu.",
  wins_vi: ["Giữ chuỗi 6 ngày"],
  focus: [{ skill: "listening", advice_vi: "Nghe 20 phút/ngày" }],
};

describe("progress.weekly_report", () => {
  it("renders its prompt", () => {
    const p = renderPrompt(progressWeeklyAgent, progressWeeklyAgent.input.parse(input));
    expect(p.user).toContain("2026-12-07");
    expect(p.promptVersion).toContain("v1");
  });
  it("accepts grounded output", () => {
    expect(validateAgentOutput(progressWeeklyAgent, input, valid).ok).toBe(true);
  });
  it("rejects a made-up total and duplicate focus skills", () => {
    const r = validateAgentOutput(progressWeeklyAgent, input, {
      ...valid,
      totalMinutes: 700,
      focus: [valid.focus[0], { skill: "listening", advice_vi: "x" }],
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/totalMinutes must be 612.*|distinct/);
  });
});
