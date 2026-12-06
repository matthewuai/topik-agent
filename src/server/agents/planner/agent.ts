import { z } from "zod";
import type { AgentDefinition } from "@/server/agents/core/types";

const targetsSchema = z.object({
  new_words: z.number().int().min(0).max(250),
  grammar_points: z.number().int().min(0).max(12),
  reading_items: z.number().int().min(0).max(60),
  listening_items: z.number().int().min(0).max(60),
  writing_tasks: z.number().int().min(0).max(10),
});

export const plannerAdjustInput = z.object({
  weekId: z.uuid(),
  weekNumber: z.number().int().min(1).max(60),
  remainingWeeks: z.number().int().min(0),
  nextWeekTargets: targetsSchema,
  lastWeek: z.object({
    plannedMinutes: z.record(z.string(), z.number()),
    actualMinutes: z.record(z.string(), z.number()),
    accuracyBySkill: z.record(z.string(), z.number().min(0).max(1).nullable()),
    reviews: z.number().int().min(0),
    lapses: z.number().int().min(0),
    tasksDone: z.number().int().min(0),
    tasksTotal: z.number().int().min(0),
  }),
});

export const plannerAdjustOutput = z.object({ targets: targetsSchema, rationale_vi: z.string().min(1) });

export type PlannerAdjustInput = z.infer<typeof plannerAdjustInput>;
export type PlannerAdjustOutput = z.infer<typeof plannerAdjustOutput>;

/** Each target may move at most ±20 % (and at least ±1 for small numbers) from the syllabus value. */
export function validatePlannerAdjust(out: PlannerAdjustOutput, input: PlannerAdjustInput): string[] {
  const p: string[] = [];
  for (const [k, base] of Object.entries(input.nextWeekTargets) as [string, number][]) {
    const v = out.targets[k as keyof PlannerAdjustOutput["targets"]];
    const delta = Math.max(1, Math.ceil(base * 0.2));
    if (Math.abs(v - base) > delta) p.push(`targets.${k} must stay within ${base - delta}–${base + delta}`);
  }
  return p;
}

export const plannerAdjustAgent: AgentDefinition<typeof plannerAdjustInput, typeof plannerAdjustOutput> = {
  name: "planner",
  task: "adjust_week",
  promptVersion: 1,
  input: plannerAdjustInput,
  output: plannerAdjustOutput,
  maxTokens: 1500,
  validate: validatePlannerAdjust,
  templateVars: (i) => ({ week_number: String(i.weekNumber) }),
};
