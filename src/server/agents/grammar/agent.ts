import { z } from "zod";
import type { AgentDefinition } from "@/server/agents/core/types";
import { exampleSchema, mcqItemSchema, mcqProblems, topikLevelSchema } from "@/server/agents/shared-schemas";

export const grammarExplainInput = z.object({
  grammarId: z.uuid(),
  pattern: z.string().min(1),
  meaning_vi: z.string(),
  level: topikLevelSchema,
  knownPatterns: z.array(z.string()).max(100),
});

export const grammarExplainOutput = z.object({
  meaning_vi: z.string().min(1),
  formRules: z.array(z.object({ condition: z.string(), form: z.string(), example: z.string() })).min(1).max(8),
  usageNotes_vi: z.array(z.string()).max(6),
  examples: z.array(exampleSchema).min(4).max(6),
  commonErrors: z.array(z.object({ wrong: z.string(), right: z.string(), why_vi: z.string() })).max(5),
  contrastWith: z.array(z.object({ pattern: z.string(), difference_vi: z.string() })).max(4),
  practice: z.array(mcqItemSchema).min(3).max(5),
});

export type GrammarExplainInput = z.infer<typeof grammarExplainInput>;
export type GrammarExplainOutput = z.infer<typeof grammarExplainOutput>;

export function validateGrammarExplain(out: GrammarExplainOutput): string[] {
  return mcqProblems(out.practice, "practice");
}

export const grammarExplainAgent: AgentDefinition<typeof grammarExplainInput, typeof grammarExplainOutput> = {
  name: "grammar",
  task: "explain",
  promptVersion: 1,
  input: grammarExplainInput,
  output: grammarExplainOutput,
  maxTokens: 5000,
  validate: (o) => validateGrammarExplain(o),
};
