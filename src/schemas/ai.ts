import { z } from "zod";

export const writingTypes = ["writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"] as const;

export const writingSubmitSchema = z.object({
  questionType: z.enum(writingTypes),
  prompt: z.string().trim().min(5).max(3000),
  answer: z.string().trim().min(1).max(2000),
  timeSpentSec: z.number().int().min(0).max(86_400).nullable().optional(),
});

export const manualResultSchema = z.object({ text: z.string().min(2).max(100_000) });

export const agentRequestSchema = z.discriminatedUnion("task", [
  z.object({ task: z.literal("grammar.explain"), grammarId: z.uuid() }),
  z.object({ task: z.literal("vocabulary.enrich") }),
  z.object({
    task: z.literal("reading.generate"),
    topicHint: z.string().trim().max(200).default(""),
    questionCount: z.number().int().min(2).max(5).default(3),
  }),
  z.object({ task: z.literal("planner.adjust_week") }),
]);
export type AgentRequest = z.infer<typeof agentRequestSchema>;
