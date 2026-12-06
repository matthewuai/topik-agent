import { z } from "zod";
import { countChars } from "@/server/domain/char-count";
import type { AgentDefinition } from "@/server/agents/core/types";
import { mcqItemSchema, mcqProblems, topikLevelSchema } from "@/server/agents/shared-schemas";

export const readingGenerateInput = z.object({
  level: topikLevelSchema,
  topicHint: z.string().max(200),
  questionCount: z.number().int().min(2).max(5),
  vocabFocus: z.array(z.string()).max(20),
});

export const readingGenerateOutput = z.object({
  title: z.string().min(1).max(80),
  passage_ko: z.string().min(1),
  questions: z.array(mcqItemSchema.extend({ type: z.enum(["main_idea", "detail", "blank_fill", "order", "agree", "inference"]) })),
});

export type ReadingGenerateInput = z.infer<typeof readingGenerateInput>;
export type ReadingGenerateOutput = z.infer<typeof readingGenerateOutput>;

/** Passage length band (characters incl. spaces) per level. */
export const PASSAGE_BAND: Record<z.infer<typeof topikLevelSchema>, { min: number; max: number }> = {
  topik1_1: { min: 60, max: 300 },
  topik1_2: { min: 100, max: 400 },
  topik2_3: { min: 200, max: 700 },
  topik2_4: { min: 300, max: 900 },
  topik2_5: { min: 400, max: 1100 },
  topik2_6: { min: 400, max: 1300 },
};

export function validateReadingGenerate(out: ReadingGenerateOutput, input: ReadingGenerateInput): string[] {
  const p = mcqProblems(out.questions, "questions");
  if (out.questions.length !== input.questionCount) p.push(`questions must have exactly ${input.questionCount} items`);
  const band = PASSAGE_BAND[input.level];
  const n = countChars(out.passage_ko);
  if (n < band.min || n > band.max) p.push(`passage_ko must be ${band.min}–${band.max} characters (is ${n})`);
  return p;
}

export const readingGenerateAgent: AgentDefinition<typeof readingGenerateInput, typeof readingGenerateOutput> = {
  name: "reading",
  task: "generate",
  promptVersion: 1,
  input: readingGenerateInput,
  output: readingGenerateOutput,
  maxTokens: 4000,
  validate: validateReadingGenerate,
  templateVars: (i) => ({ min_chars: String(PASSAGE_BAND[i.level].min), max_chars: String(PASSAGE_BAND[i.level].max) }),
};
