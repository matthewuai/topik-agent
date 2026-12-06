// Deterministic grading of objective items (never AI). Pure, no I/O.
import { z } from "zod";

export const answerKeySchema = z.union([
  z.object({ correct: z.array(z.number().int().min(0)).min(1) }), // mcq, word/sentence insertion
  z.object({ accepted: z.array(z.string().min(1)).min(1) }), // fill_blank, short_answer, typing_drill
  z.object({ order: z.array(z.number().int().min(0)).min(2) }), // ordering
  z.object({ pairs: z.record(z.string(), z.string()) }), // drag_drop: slot → option id
]);
export type AnswerKey = z.infer<typeof answerKeySchema>;

export const responseSchema = z.union([
  z.object({ choice: z.number().int().min(0) }),
  z.object({ choices: z.array(z.number().int().min(0)).max(10) }),
  z.object({ text: z.string().max(500) }),
  z.object({ order: z.array(z.number().int().min(0)).max(20) }),
  z.object({ pairs: z.record(z.string(), z.string()) }),
]);
export type ExerciseResponse = z.infer<typeof responseSchema>;

export type GradeResult = { isCorrect: boolean; score: number };

/** Normalizes Korean/Latin free text: NFC, trims, collapses spaces, drops final punctuation. */
export function normalizeAnswer(s: string): string {
  return s.normalize("NFC").trim().replace(/\s+/g, " ").replace(/[.!?。,]+$/u, "").toLowerCase();
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);

export function grade(key: AnswerKey, response: ExerciseResponse, points: number): GradeResult {
  let ok = false;
  if ("correct" in key) {
    if ("choice" in response) ok = key.correct.length === 1 && key.correct[0] === response.choice;
    else if ("choices" in response) ok = sameSet(key.correct, response.choices);
  } else if ("accepted" in key) {
    if ("text" in response) {
      const r = normalizeAnswer(response.text);
      ok = r.length > 0 && key.accepted.some((a) => normalizeAnswer(a) === r);
    }
  } else if ("order" in key) {
    if ("order" in response) ok = key.order.length === response.order.length && key.order.every((v, i) => v === response.order[i]);
  } else if ("pairs" in response) {
    const slots = Object.keys(key.pairs);
    ok = slots.length === Object.keys(response.pairs).length && slots.every((s) => key.pairs[s] === response.pairs[s]);
  }
  return { isCorrect: ok, score: ok ? points : 0 };
}
