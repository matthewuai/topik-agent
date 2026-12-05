import { z } from "zod";
import type { AgentDefinition } from "@/server/agents/core/types";
import { exampleSchema, topikLevelSchema } from "@/server/agents/shared-schemas";

export const vocabEnrichInput = z.object({
  items: z.array(z.object({ id: z.uuid(), word: z.string().min(1), pos: z.string().nullable().optional() })).min(1).max(30),
  level: topikLevelSchema,
});

export const vocabEnrichOutput = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      meaning_vi: z.string().min(1),
      hanja: z.string().nullable(),
      examples: z.array(exampleSchema).min(2).max(3),
      collocations: z.array(z.string()).max(5),
      confusables: z.array(z.string()).max(3),
      mnemonic_vi: z.string().optional(),
    }),
  ),
});

export type VocabEnrichInput = z.infer<typeof vocabEnrichInput>;
export type VocabEnrichOutput = z.infer<typeof vocabEnrichOutput>;

/** Stem used to find a word inside an example: drops 다 and allows a changed final syllable. */
export function wordStems(word: string): string[] {
  const w = word.replace(/\s*\(.*\)$/, "").trim();
  const stem = w.endsWith("다") && w.length > 1 ? w.slice(0, -1) : w;
  const out = new Set([w, stem]);
  if (stem.length > 1) out.add(stem.slice(0, -1));
  return [...out].filter(Boolean);
}

export function validateVocabEnrich(out: VocabEnrichOutput, input: VocabEnrichInput): string[] {
  const p: string[] = [];
  const want = new Map(input.items.map((i) => [i.id, i]));
  const got = new Set(out.items.map((i) => i.id));
  if (out.items.length !== input.items.length || [...want.keys()].some((id) => !got.has(id))) {
    p.push("items must match the input ids one-to-one");
  }
  out.items.forEach((item, idx) => {
    const src = want.get(item.id);
    if (!src) return p.push(`items[${idx}].id is not in the input`);
    const stems = wordStems(src.word);
    item.examples.forEach((ex, j) => {
      if (!stems.some((s) => ex.ko.includes(s))) p.push(`items[${idx}].examples[${j}].ko must contain "${src.word}"`);
    });
  });
  return p;
}

export const vocabEnrichAgent: AgentDefinition<typeof vocabEnrichInput, typeof vocabEnrichOutput> = {
  name: "vocabulary",
  task: "enrich",
  promptVersion: 1,
  input: vocabEnrichInput,
  output: vocabEnrichOutput,
  maxTokens: 6000,
  validate: validateVocabEnrich,
};
