import { z } from "zod";
import { responseSchema } from "@/server/domain/scoring";

export const skillSchema = z.enum(["vocabulary", "grammar", "listening", "reading", "writing", "review"]);

export const reviewRequestSchema = z.object({
  cardId: z.uuid(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  mode: z.enum(["recognition", "recall", "typing"]).default("recognition"),
});

export const startSessionSchema = z.object({
  skill: skillSchema,
  dailyTaskId: z.uuid().nullable().optional(),
});

export const finishSessionSchema = z.object({
  activeSeconds: z.number().int().min(0).max(86_400),
  completeTask: z.boolean().default(false),
  summary: z.record(z.string(), z.unknown()).optional(),
});

export const attemptRequestSchema = z.object({
  response: responseSchema,
  sessionId: z.uuid().nullable().optional(),
  timeSpentSec: z.number().int().min(0).max(86_400).nullable().optional(),
});

export const learnWordsSchema = z.object({ vocabularyIds: z.array(z.uuid()).min(1).max(50) });

export const taskStatusSchema = z.object({ status: z.enum(["pending", "done", "skipped"]) });

export const idParamSchema = z.object({ id: z.uuid() });
