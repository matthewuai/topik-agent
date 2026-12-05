import { z } from "zod";

export const topikLevelSchema = z.enum(["topik1_1", "topik1_2", "topik2_3", "topik2_4", "topik2_5", "topik2_6"]);
export const exampleSchema = z.object({ ko: z.string().min(1), vi: z.string().min(1) });

export const mcqItemSchema = z.object({
  stem_ko: z.string().min(1),
  stem_vi: z.string().optional(),
  options: z.array(z.string().min(1)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation_vi: z.string().min(1),
});
export type McqItem = z.infer<typeof mcqItemSchema>;

/** Problems with a list of MCQ items (pure). */
export function mcqProblems(items: McqItem[], label: string): string[] {
  const out: string[] = [];
  items.forEach((q, i) => {
    if (new Set(q.options.map((o) => o.trim())).size !== q.options.length) out.push(`${label}[${i}].options must be unique`);
  });
  return out;
}
