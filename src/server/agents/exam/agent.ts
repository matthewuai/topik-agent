import { z } from "zod";
import type { AgentDefinition } from "@/server/agents/core/types";

const section = z.object({ earned: z.number().min(0), max: z.number().min(0) });

export const examAnalyzeInput = z.object({
  attemptId: z.uuid(),
  format: z.enum(["ibt", "pbt"]),
  scaledTotal: z.number().min(0),
  sections: z.object({ listening: section, reading: section, writing: section }),
  perQuestion: z
    .array(z.object({ section: z.enum(["listening", "reading", "writing"]), no: z.number().int().nullable(), type: z.string(), correct: z.boolean().nullable() }))
    .max(120),
  minutesUsed: z.number().min(0),
  minutesAllowed: z.number().min(0),
});

export const examAnalyzeOutput = z.object({
  strengths_vi: z.array(z.string()).max(6),
  weaknesses: z.array(z.object({ questionType: z.string(), accuracy: z.number().min(0).max(1), advice_vi: z.string() })).max(8),
  timeManagement_vi: z.string(),
  nextFocus: z.array(z.object({ skill: z.enum(["vocabulary", "grammar", "listening", "reading", "writing"]), minutesPerDay: z.number().int().min(0).max(180) })).max(5),
  summary_vi: z.string().min(1),
});

export type ExamAnalyzeInput = z.infer<typeof examAnalyzeInput>;
export type ExamAnalyzeOutput = z.infer<typeof examAnalyzeOutput>;

/** Scores are computed in code; the agent only analyses. Accuracies must match the data. */
export function validateExamAnalyze(out: ExamAnalyzeOutput, input: ExamAnalyzeInput): string[] {
  const p: string[] = [];
  const byType = new Map<string, { n: number; ok: number }>();
  for (const q of input.perQuestion) {
    if (q.correct === null) continue;
    const cur = byType.get(q.type) ?? { n: 0, ok: 0 };
    byType.set(q.type, { n: cur.n + 1, ok: cur.ok + (q.correct ? 1 : 0) });
  }
  out.weaknesses.forEach((w, i) => {
    const s = byType.get(w.questionType);
    if (!s) return p.push(`weaknesses[${i}].questionType "${w.questionType}" is not in perQuestion`);
    if (Math.abs(s.ok / s.n - w.accuracy) > 0.05) p.push(`weaknesses[${i}].accuracy must be ${(s.ok / s.n).toFixed(2)}`);
  });
  return p;
}

export const examAnalyzeAgent: AgentDefinition<typeof examAnalyzeInput, typeof examAnalyzeOutput> = {
  name: "exam",
  task: "analyze_attempt",
  promptVersion: 1,
  input: examAnalyzeInput,
  output: examAnalyzeOutput,
  maxTokens: 2500,
  validate: validateExamAnalyze,
};
