import "server-only";
import { answerKeySchema } from "@/server/domain/scoring";
import {
  choicePromptSchema,
  choiceTypes,
  dragDropPromptSchema,
  orderingPromptSchema,
  writingItemTypes,
  writingPromptSchema,
  type exerciseFormSchema,
  type mockTestFormSchema,
} from "@/schemas/exercise";
import type { z } from "zod";
import type { Db } from "@/server/supabase-types";
import { insertExercise, listExercisesForAdmin } from "@/server/repositories/content.repository";
import { getMockTest, insertItem, insertMockTest, listItems, listMockTests, setMockStatus } from "@/server/repositories/mock.repository";
import { asJson } from "@/types/database-helpers";

export type ExerciseForm = z.infer<typeof exerciseFormSchema>;

function parseJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return Symbol.for("invalid");
  }
}

/** Validates prompt/key shapes for the type; returns problems (empty = ok). Pure. */
export function exerciseProblems(form: ExerciseForm): string[] {
  const p: string[] = [];
  const prompt = parseJson(form.promptJson);
  const key = parseJson(form.answerKeyJson);
  const isWriting = (writingItemTypes as readonly string[]).includes(form.type);
  const schema = (choiceTypes as readonly string[]).includes(form.type)
    ? choicePromptSchema
    : form.type === "ordering"
      ? orderingPromptSchema
      : form.type === "drag_drop"
        ? dragDropPromptSchema
        : writingPromptSchema;
  if (!schema.safeParse(prompt).success) p.push("prompt");
  if (!isWriting) {
    const k = answerKeySchema.safeParse(key);
    if (!k.success) p.push("answer_key");
    else {
      const shape = (choiceTypes as readonly string[]).includes(form.type) ? "correct" : form.type === "ordering" ? "order" : "pairs";
      if (!(shape in k.data)) p.push("answer_key");
      if ("correct" in k.data) {
        const n = (prompt as { options?: unknown[] }).options?.length ?? 0;
        if (k.data.correct.some((i) => i >= n)) p.push("answer_key");
      }
    }
  }
  if (form.skill === "listening" && !form.audioId) p.push("audio");
  if (isWriting && form.skill !== "writing") p.push("skill");
  return [...new Set(p)];
}

export async function createExercise(db: Db, adminUserId: string, form: ExerciseForm) {
  const isWriting = (writingItemTypes as readonly string[]).includes(form.type);
  return insertExercise(db, {
    type: form.type,
    skill: form.skill,
    level: form.level,
    topik_question_no: form.topikQuestionNo ?? null,
    audio_id: form.audioId ?? null,
    prompt: asJson(JSON.parse(form.promptJson)),
    answer_key: isWriting ? null : asJson(JSON.parse(form.answerKeyJson ?? "null")),
    answer_key_verified_by: form.keyVerified && !isWriting ? adminUserId : null,
    answer_key_verified_at: form.keyVerified && !isWriting ? new Date().toISOString() : null,
    explanation: form.explanationVi ? asJson({ vi: form.explanationVi }) : null,
    points: form.points,
    origin: form.origin,
    status: form.publish ? "published" : "draft",
  });
}

export const listAdminExercises = listExercisesForAdmin;

export async function createMockTest(db: Db, form: z.infer<typeof mockTestFormSchema>) {
  const sections = [
    { skill: "listening", minutes: form.listeningMinutes },
    { skill: "reading", minutes: form.readingMinutes },
    { skill: "writing", minutes: form.writingMinutes },
  ].filter((s) => s.minutes > 0);
  return insertMockTest(db, {
    title: form.title,
    kind: form.kind,
    format: form.format,
    origin: form.origin,
    source_reference: form.sourceReference || null,
    sections,
  });
}

export async function addMockItem(db: Db, mockTestId: string, exerciseId: string, points: number) {
  const ex = (await listExercisesForAdmin(db)).find((e) => e.id === exerciseId);
  if (!ex || !["listening", "reading", "writing"].includes(ex.skill)) return false;
  const items = await listItems(db, mockTestId);
  const section = ex.skill as "listening" | "reading" | "writing";
  const position = items.filter((i) => i.section === section).reduce((m, i) => Math.max(m, i.position), 0) + 1;
  await insertItem(db, { mock_test_id: mockTestId, exercise_id: exerciseId, section, position, points });
  return true;
}

export async function publishMockTest(db: Db, id: string) {
  const test = await getMockTest(db, id);
  if (!test) return false;
  if ((await listItems(db, id)).length === 0) return false;
  await setMockStatus(db, id, "published");
  return true;
}

export { listItems as listMockItems, getMockTest };

export const listAllMockTests = (db: Db) => listMockTests(db, false);
