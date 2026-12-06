import { z } from "zod";
import { LENGTH_RANGE, MAX_SCORE, countChars, type WritingType } from "@/server/domain/char-count";
import type { AgentDefinition } from "@/server/agents/core/types";
import { topikLevelSchema } from "@/server/agents/shared-schemas";

const writingTypes = ["writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"] as const;

export const writingGradeInput = z.object({
  questionType: z.enum(writingTypes),
  examFormat: z.enum(["ibt", "pbt"]),
  prompt: z.string().min(5).max(3000),
  answer: z.string().min(1).max(2000),
  charCount: z.number().int().min(0),
  maxScore: z.number().positive(),
  level: topikLevelSchema,
});

const rubricPart = z.object({ score: z.number().min(0), max: z.number().positive(), comment_vi: z.string().min(1) });

export const writingGradeOutput = z.object({
  score: z.number().min(0),
  maxScore: z.number().positive(),
  rubric: z.object({ content: rubricPart, structure: rubricPart, language: rubricPart }),
  corrections: z
    .array(
      z.object({
        original: z.string().min(1),
        corrected: z.string(),
        type: z.enum(["grammar", "spelling", "spacing", "word_choice", "register", "connector"]),
        reason_vi: z.string().min(1),
      }),
    )
    .max(30),
  styleIssues_vi: z.array(z.string()),
  modelAnswer_ko: z.string().min(1),
  confidence: z.number().min(0).max(1),
});

export type WritingGradeInput = z.infer<typeof writingGradeInput>;
export type WritingGradeOutput = z.infer<typeof writingGradeOutput>;

const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

export function validateWritingGrade(out: WritingGradeOutput, input: WritingGradeInput): string[] {
  const p: string[] = [];
  const parts = [out.rubric.content, out.rubric.structure, out.rubric.language];
  if (!near(out.maxScore, input.maxScore)) p.push(`maxScore must be ${input.maxScore}`);
  if (out.score > out.maxScore) p.push("score must not exceed maxScore");
  if (!near(parts.reduce((a, r) => a + r.score, 0), out.score)) p.push("rubric scores must add up to score");
  if (!near(parts.reduce((a, r) => a + r.max, 0), out.maxScore)) p.push("rubric max values must add up to maxScore");
  parts.forEach((r, i) => r.score > r.max && p.push(`rubric part ${i} score exceeds its max`));
  out.corrections.forEach((c, i) => {
    if (!input.answer.includes(c.original)) p.push(`corrections[${i}].original is not a substring of the answer`);
  });
  const range = LENGTH_RANGE[input.questionType as WritingType];
  if (range) {
    const n = countChars(out.modelAnswer_ko);
    if (n < range.min || n > range.max) p.push(`modelAnswer_ko must be ${range.min}–${range.max} characters (is ${n})`);
  }
  return p;
}

export const writingGradeAgent: AgentDefinition<typeof writingGradeInput, typeof writingGradeOutput> = {
  name: "writing",
  task: "grade",
  promptVersion: 1,
  input: writingGradeInput,
  output: writingGradeOutput,
  maxTokens: 4000,
  validate: validateWritingGrade,
  templateVars: (i) => ({
    question_type: i.questionType,
    max_score: String(i.maxScore),
    length_rule: (() => {
      const r = LENGTH_RANGE[i.questionType as WritingType];
      return r ? `${r.min}–${r.max}` : "không áp dụng";
    })(),
  }),
};

export { MAX_SCORE };
