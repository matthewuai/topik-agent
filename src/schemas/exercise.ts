import { z } from "zod";

// Exercise prompt shapes per type (prompt jsonb). Answer keys: see server/domain/scoring.ts.
export const choiceTypes = ["mcq", "word_insertion", "sentence_insertion"] as const;
export const writingItemTypes = ["writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"] as const;

export const choicePromptSchema = z.object({
  stem_ko: z.string().min(1),
  stem_vi: z.string().optional(),
  context_ko: z.string().optional(),
  options: z.array(z.string().min(1)).min(2).max(5),
});
export const orderingPromptSchema = z.object({ stem_ko: z.string().min(1), items: z.array(z.string().min(1)).min(2).max(8) });
export const dragDropPromptSchema = z.object({
  stem_ko: z.string().min(1),
  context_ko: z.string().optional(),
  slots: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(1).max(8),
  options: z.array(z.object({ id: z.string().min(1), text: z.string().min(1) })).min(1).max(10),
});
export const writingPromptSchema = z.object({ text: z.string().min(1) });

export type ChoicePrompt = z.infer<typeof choicePromptSchema>;
export type OrderingPrompt = z.infer<typeof orderingPromptSchema>;
export type DragDropPrompt = z.infer<typeof dragDropPromptSchema>;

const level = z.enum(["topik1_1", "topik1_2", "topik2_3", "topik2_4", "topik2_5", "topik2_6"]);

/** Admin exercise editor (FormData strings). */
export const exerciseFormSchema = z.object({
  type: z.enum([...choiceTypes, "ordering", "drag_drop", ...writingItemTypes]),
  skill: z.enum(["listening", "reading", "writing", "grammar", "vocabulary"]),
  level,
  topikQuestionNo: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().min(1).max(54).optional()),
  audioId: z.preprocess((v) => (v === "" ? undefined : v), z.uuid().optional()),
  origin: z.enum(["curated", "official"]),
  points: z.coerce.number().min(0.5).max(100),
  promptJson: z.string().min(2).max(20_000),
  answerKeyJson: z.string().max(5_000).optional(),
  explanationVi: z.string().max(2_000).optional(),
  keyVerified: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  publish: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export const audioFormSchema = z.object({
  storagePath: z.string().regex(/^[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|wav|webm)$/i),
  title: z.string().trim().min(1).max(200),
  sourceName: z.string().trim().min(1).max(200),
  sourceUrl: z.preprocess((v) => (v === "" ? undefined : v), z.url().optional()),
  sourceReference: z.string().trim().max(200).optional(),
  level,
  transcript: z.string().max(20_000).optional(),
  transcriptSource: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["curated", "official"]).optional()),
  rightsStatus: z.enum(["unknown", "personal_use", "licensed", "public_domain", "prohibited"]),
  rightsNotes: z.string().max(2_000).optional(),
});

export const mockTestFormSchema = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(["full_topik2", "section", "mini"]),
  format: z.enum(["ibt", "pbt"]),
  origin: z.enum(["curated", "official"]),
  sourceReference: z.string().trim().max(200).optional(),
  listeningMinutes: z.coerce.number().int().min(0).max(180),
  readingMinutes: z.coerce.number().int().min(0).max(180),
  writingMinutes: z.coerce.number().int().min(0).max(180),
});

export const answerRequestSchema = z.object({ itemId: z.uuid(), response: z.unknown() });
