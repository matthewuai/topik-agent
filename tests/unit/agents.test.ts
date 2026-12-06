import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { validateAgentOutput, extractJson } = await import("@/server/agents/core/validate-output");
const { renderPrompt, fillTemplate, repairPromptText } = await import("@/server/agents/core/prompt-loader");
const { resolveProvider } = await import("@/server/agents/core/provider");
const { writingGradeAgent } = await import("@/server/agents/writing/agent");
const { vocabEnrichAgent, wordStems } = await import("@/server/agents/vocabulary/agent");
const { grammarExplainAgent } = await import("@/server/agents/grammar/agent");
const { readingGenerateAgent } = await import("@/server/agents/reading/agent");
const { plannerAdjustAgent } = await import("@/server/agents/planner/agent");

const fixture = JSON.parse(readFileSync("tests/fixtures/agents/writing-grade.json", "utf8")) as { input: unknown; valid: Record<string, unknown> };
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe("pipeline helpers", () => {
  it("extracts JSON from fenced or chatty replies", () => {
    expect(extractJson('Here:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('blah {"a":{"b":2}} blah')).toEqual({ a: { b: 2 } });
    expect(() => extractJson("no json")).toThrow();
  });
  it("fillTemplate rejects unknown placeholders", () => {
    expect(fillTemplate("a {{x}}", { x: "1" })).toBe("a 1");
    expect(() => fillTemplate("{{y}}", {})).toThrow(/missing/);
  });
  it("defaults to manual; api only with key and budget", () => {
    const base = { overrides: {}, monthlyCapUsd: 0, spentThisMonthUsd: 0, hasApiKey: false };
    expect(resolveProvider("writing", base)).toBe("manual");
    expect(resolveProvider("writing", { ...base, overrides: { writing: "api" } })).toBe("manual");
    expect(resolveProvider("writing", { overrides: { writing: "api" }, monthlyCapUsd: 5, spentThisMonthUsd: 1, hasApiKey: true })).toBe("api");
    expect(resolveProvider("writing", { overrides: { writing: "api" }, monthlyCapUsd: 5, spentThisMonthUsd: 5, hasApiKey: true })).toBe("manual");
  });
});

describe("prompts render for every agent", () => {
  it.each([
    [writingGradeAgent, fixture.input],
    [vocabEnrichAgent, { items: [{ id: "00000000-0000-4000-8000-000000000001", word: "학교" }], level: "topik1_1" }],
    [grammarExplainAgent, { grammarId: "00000000-0000-4000-8000-000000000001", pattern: "N은/는", meaning_vi: "x", level: "topik1_1", knownPatterns: [] }],
    [readingGenerateAgent, { level: "topik1_1", topicHint: "가족", questionCount: 2, vocabFocus: [] }],
    [plannerAdjustAgent, { weekId: "00000000-0000-4000-8000-000000000009", weekNumber: 2, remainingWeeks: 34, nextWeekTargets: { new_words: 40, grammar_points: 2, reading_items: 5, listening_items: 5, writing_tasks: 2 }, lastWeek: { plannedMinutes: {}, actualMinutes: {}, accuracyBySkill: {}, reviews: 0, lapses: 0, tasksDone: 0, tasksTotal: 0 } }],
  ] as const)("%#", (def, input) => {
    const p = renderPrompt(def, def.input.parse(input));
    expect(p.system).toContain("<input>");
    expect(p.user).toContain("<input>");
    expect(p.user).toContain('"type": "object"');
    expect(p.promptVersion).toMatch(/\.v1$/);
    expect(repairPromptText(["x: bad"], def)).toContain("- x: bad");
  });
});

describe("writing.grade validation", () => {
  const input = writingGradeAgent.input.parse(fixture.input);
  it("accepts the valid fixture (as object and as pasted text)", () => {
    expect(validateAgentOutput(writingGradeAgent, input, fixture.valid).ok).toBe(true);
    expect(validateAgentOutput(writingGradeAgent, input, "```json\n" + JSON.stringify(fixture.valid) + "\n```").ok).toBe(true);
  });
  it("rejects schema-invalid output", () => {
    const bad = clone(fixture.valid);
    delete bad.rubric;
    const r = validateAgentOutput(writingGradeAgent, input, bad);
    expect(r.ok).toBe(false);
  });
  it("rejects semantically invalid output", () => {
    type G = { score: number; maxScore: number; modelAnswer_ko: string; corrections: { original: string }[] };
    const cases: [string, (o: G) => void, RegExp][] = [
      ["sum", (o) => (o.score = 20), /add up to score/],
      ["max", (o) => (o.maxScore = 50), /maxScore must be 30/],
      ["substring", (o) => (o.corrections[0]!.original = "없는 문장"), /substring/],
      ["length", (o) => (o.modelAnswer_ko = "짧다"), /200–300/],
    ];
    for (const [, mutate, msg] of cases) {
      const o = clone(fixture.valid) as unknown as G;
      mutate(o);
      const r = validateAgentOutput(writingGradeAgent, input, o);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.join("\n")).toMatch(msg);
    }
  });
});

describe("vocabulary.enrich validation", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  const input = { items: [{ id, word: "먹다" }], level: "topik1_1" as const };
  const out = (examples: string[]) => ({
    items: [{ id, meaning_vi: "ăn", hanja: null, examples: examples.map((ko) => ({ ko, vi: "x" })), collocations: [], confusables: [] }],
  });
  it("stems verbs", () => expect(wordStems("먹다")).toContain("먹"));
  it("accepts conjugated examples", () => expect(validateAgentOutput(vocabEnrichAgent, input, out(["밥을 먹어요.", "빵을 먹었어요."])).ok).toBe(true));
  it("rejects examples without the word and id mismatches", () => {
    expect(validateAgentOutput(vocabEnrichAgent, input, out(["학교에 가요.", "밥을 먹어요."])).ok).toBe(false);
    const wrongId = out(["밥을 먹어요.", "먹자."]);
    wrongId.items[0]!.id = "00000000-0000-4000-8000-000000000002";
    expect(validateAgentOutput(vocabEnrichAgent, input, wrongId).ok).toBe(false);
  });
});

describe("grammar / reading / planner validation", () => {
  const q = (options: string[]) => ({ stem_ko: "저( ) 학생이에요.", options, answerIndex: 0, explanation_vi: "x" });
  it("grammar practice needs unique options", () => {
    const base = {
      meaning_vi: "x", formRules: [{ condition: "a", form: "b", example: "c" }], usageNotes_vi: [],
      examples: Array.from({ length: 4 }, () => ({ ko: "가", vi: "a" })), commonErrors: [], contrastWith: [],
      practice: [q(["는", "은", "를", "이"]), q(["는", "은", "를", "이"]), q(["는", "은", "를", "이"])],
    };
    expect(validateAgentOutput(grammarExplainAgent, {}, base).ok).toBe(true);
    base.practice[0] = q(["는", "는", "를", "이"]);
    expect(validateAgentOutput(grammarExplainAgent, {}, base).ok).toBe(false);
  });
  it("reading passage length and question count are enforced", () => {
    const input = { level: "topik1_1" as const, topicHint: "", questionCount: 1, vocabFocus: [] };
    const passage = "저는 민입니다. ".repeat(8);
    const ok = { title: "t", passage_ko: passage, questions: [{ ...q(["a", "b", "c", "d"]), type: "detail" }] };
    expect(validateAgentOutput(readingGenerateAgent, input, ok).ok).toBe(true);
    expect(validateAgentOutput(readingGenerateAgent, input, { ...ok, passage_ko: "짧다" }).ok).toBe(false);
    expect(validateAgentOutput(readingGenerateAgent, { ...input, questionCount: 2 }, ok).ok).toBe(false);
  });
  it("planner changes are bounded to ±20 %", () => {
    const t = { new_words: 100, grammar_points: 5, reading_items: 15, listening_items: 15, writing_tasks: 2 };
    const input = { weekId: "00000000-0000-4000-8000-000000000009", weekNumber: 3, remainingWeeks: 33, nextWeekTargets: t, lastWeek: { plannedMinutes: {}, actualMinutes: {}, accuracyBySkill: {}, reviews: 0, lapses: 0, tasksDone: 0, tasksTotal: 0 } };
    expect(validateAgentOutput(plannerAdjustAgent, input, { targets: { ...t, new_words: 80 }, rationale_vi: "x" }).ok).toBe(true);
    expect(validateAgentOutput(plannerAdjustAgent, input, { targets: { ...t, new_words: 70 }, rationale_vi: "x" }).ok).toBe(false);
    expect(validateAgentOutput(plannerAdjustAgent, input, { targets: { ...t, writing_tasks: 3 }, rationale_vi: "x" }).ok).toBe(true);
  });
});
