import { describe, expect, it } from "vitest";
import { answerKeySchema, grade, normalizeAnswer } from "@/server/domain/scoring";

describe("grade", () => {
  it("mcq single choice", () => {
    expect(grade({ correct: [1] }, { choice: 1 }, 2)).toEqual({ isCorrect: true, score: 2 });
    expect(grade({ correct: [1] }, { choice: 0 }, 2)).toEqual({ isCorrect: false, score: 0 });
  });
  it("multi choice needs the exact set", () => {
    expect(grade({ correct: [0, 2] }, { choices: [2, 0] }, 3).isCorrect).toBe(true);
    expect(grade({ correct: [0, 2] }, { choices: [0] }, 3).isCorrect).toBe(false);
  });
  it("text answers are normalized", () => {
    expect(grade({ accepted: ["학교에 가요"] }, { text: "  학교에   가요. " }, 2).isCorrect).toBe(true);
    expect(grade({ accepted: ["학교에 가요"] }, { text: "" }, 2).isCorrect).toBe(false);
  });
  it("ordering and drag-drop", () => {
    expect(grade({ order: [2, 0, 1] }, { order: [2, 0, 1] }, 2).isCorrect).toBe(true);
    expect(grade({ order: [2, 0, 1] }, { order: [0, 2, 1] }, 2).isCorrect).toBe(false);
    expect(grade({ pairs: { a: "x", b: "y" } }, { pairs: { b: "y", a: "x" } }, 2).isCorrect).toBe(true);
    expect(grade({ pairs: { a: "x", b: "y" } }, { pairs: { a: "y", b: "x" } }, 2).isCorrect).toBe(false);
  });
  it("mismatched response shape is wrong, never an error", () => {
    expect(grade({ correct: [1] }, { text: "1" }, 2).isCorrect).toBe(false);
  });
  it("normalizes NFD Hangul", () => {
    expect(normalizeAnswer("가".normalize("NFD"))).toBe("가");
  });
  it("validates keys", () => {
    expect(answerKeySchema.safeParse({ correct: [] }).success).toBe(false);
    expect(answerKeySchema.safeParse({ correct: [1] }).success).toBe(true);
  });
});
