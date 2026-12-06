import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { exerciseProblems } = await import("@/server/services/admin.service");

const base = {
  type: "mcq" as const,
  skill: "reading" as const,
  level: "topik2_3" as const,
  origin: "curated" as const,
  points: 2,
  promptJson: JSON.stringify({ stem_ko: "q", options: ["a", "b", "c", "d"] }),
  answerKeyJson: JSON.stringify({ correct: [1] }),
  keyVerified: true,
  publish: true,
};

describe("exerciseProblems", () => {
  it("accepts a valid MCQ", () => expect(exerciseProblems(base)).toEqual([]));
  it("rejects keys out of range or of the wrong shape", () => {
    expect(exerciseProblems({ ...base, answerKeyJson: JSON.stringify({ correct: [4] }) })).toContain("answer_key");
    expect(exerciseProblems({ ...base, answerKeyJson: JSON.stringify({ order: [0, 1] }) })).toContain("answer_key");
    expect(exerciseProblems({ ...base, answerKeyJson: "not json" })).toContain("answer_key");
  });
  it("listening needs audio; writing needs no key", () => {
    expect(exerciseProblems({ ...base, skill: "listening" })).toContain("audio");
    expect(exerciseProblems({ ...base, type: "writing_53", skill: "writing", promptJson: JSON.stringify({ text: "x" }), answerKeyJson: "" })).toEqual([]);
  });
  it("ordering and drag-drop shapes", () => {
    expect(
      exerciseProblems({ ...base, type: "ordering", promptJson: JSON.stringify({ stem_ko: "q", items: ["가", "나"] }), answerKeyJson: JSON.stringify({ order: [1, 0] }) }),
    ).toEqual([]);
    expect(
      exerciseProblems({
        ...base,
        type: "drag_drop",
        promptJson: JSON.stringify({ stem_ko: "q", slots: [{ id: "s1", label: "㉠" }], options: [{ id: "o1", text: "x" }] }),
        answerKeyJson: JSON.stringify({ pairs: { s1: "o1" } }),
      }),
    ).toEqual([]);
  });
});
