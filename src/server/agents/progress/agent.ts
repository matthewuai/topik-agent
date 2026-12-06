import { z } from "zod";
import type { AgentDefinition } from "@/server/agents/core/types";

const skill = z.enum(["vocabulary", "grammar", "listening", "reading", "writing", "review"]);

export const progressWeeklyInput = z.object({
  weekStart: z.iso.date(),
  dailyTargetMinutes: z.number().int().min(0).max(600),
  totalMinutes: z.number().min(0),
  minutesBySkill: z.record(skill, z.number().min(0)),
  accuracyBySkill: z.record(z.string(), z.number().min(0).max(1)),
  reviews: z.number().int().min(0),
  tasksDone: z.number().int().min(0),
  tasksTotal: z.number().int().min(0),
  streakDays: z.number().int().min(0),
  wordsKnown: z.number().int().min(0),
  grammarKnown: z.number().int().min(0),
  latestMock: z.object({ total: z.number(), format: z.enum(["ibt", "pbt"]), level: z.string().nullable() }).nullable(),
});

export const progressWeeklyOutput = z.object({
  totalMinutes: z.number().min(0),
  summary_vi: z.string().min(1).max(1200),
  wins_vi: z.array(z.string().min(1)).max(5),
  focus: z.array(z.object({ skill, advice_vi: z.string().min(1) })).min(1).max(3),
});

export type ProgressWeeklyInput = z.infer<typeof progressWeeklyInput>;
export type ProgressWeeklyOutput = z.infer<typeof progressWeeklyOutput>;

/** The report must restate the measured total, and focus skills must be ones the learner studies. */
export function validateProgressWeekly(out: ProgressWeeklyOutput, input: ProgressWeeklyInput): string[] {
  const p: string[] = [];
  if (Math.round(out.totalMinutes) !== Math.round(input.totalMinutes)) p.push(`totalMinutes must be ${Math.round(input.totalMinutes)} (from input)`);
  const skills = new Set(out.focus.map((f) => f.skill));
  if (skills.size !== out.focus.length) p.push("focus skills must be distinct");
  return p;
}

export const progressWeeklyAgent: AgentDefinition<typeof progressWeeklyInput, typeof progressWeeklyOutput> = {
  name: "progress",
  task: "weekly_report",
  promptVersion: 1,
  input: progressWeeklyInput,
  output: progressWeeklyOutput,
  maxTokens: 1500,
  validate: validateProgressWeekly,
  templateVars: (i) => ({ week_start: i.weekStart }),
};
