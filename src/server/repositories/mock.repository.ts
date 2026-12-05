import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

export type MockTest = Tables<"mock_tests">;
export type MockItem = Tables<"mock_test_items">;
export type TestAttempt = Tables<"test_attempts">;
export type TestAnswer = Tables<"test_answers">;

export async function listMockTests(db: Db, publishedOnly: boolean): Promise<MockTest[]> {
  let q = db.from("mock_tests").select("*");
  if (publishedOnly) q = q.eq("status", "published");
  const { data, error } = await q.order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getMockTest(db: Db, id: string): Promise<MockTest | null> {
  const { data, error } = await db.from("mock_tests").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

const ITEM_EXERCISE = "id, type, skill, level, prompt, points, audio_id, passage_id, topik_question_no";
export type ItemWithExercise = MockItem & {
  exercises: { id: string; type: string; skill: string; level: string; prompt: unknown; points: number; audio_id: string | null; passage_id: string | null; topik_question_no: number | null } | null;
};

export async function listItems(db: Db, mockTestId: string): Promise<ItemWithExercise[]> {
  const { data, error } = await db
    .from("mock_test_items")
    .select(`*, exercises(${ITEM_EXERCISE})`)
    .eq("mock_test_id", mockTestId)
    .order("section")
    .order("position");
  if (error) throw error;
  return data as unknown as ItemWithExercise[];
}

export async function insertMockTest(db: Db, row: Pick<MockTest, "title" | "kind" | "format" | "origin" | "source_reference"> & { sections: unknown }) {
  const { data, error } = await db.from("mock_tests").insert({ ...row, sections: asJson(row.sections), status: "draft" }).select("*").single();
  if (error) throw error;
  return data;
}

export async function setMockStatus(db: Db, id: string, status: MockTest["status"]) {
  const { error } = await db.from("mock_tests").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function insertItem(db: Db, row: Pick<MockItem, "mock_test_id" | "exercise_id" | "section" | "position" | "points">) {
  const { error } = await db.from("mock_test_items").insert(row);
  if (error) throw error;
}

// ---- attempts: server-written (service role) ----

export async function insertAttempt(admin: Db, row: { user_id: string; mock_test_id: string; deadline_at: string }): Promise<TestAttempt> {
  const { data, error } = await admin.from("test_attempts").insert(row).select("*").single();
  if (error) throw error;
  return data;
}

export async function getAttempt(db: Db, userId: string, id: string): Promise<TestAttempt | null> {
  const { data, error } = await db.from("test_attempts").select("*").eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listAttempts(db: Db, userId: string, limit = 20) {
  const { data, error } = await db
    .from("test_attempts")
    .select("*, mock_tests(title, format)")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function updateAttempt(admin: Db, userId: string, id: string, patch: Partial<Omit<TestAttempt, "analysis">> & { analysis?: unknown }) {
  const { analysis, ...rest } = patch;
  const { error } = await admin
    .from("test_attempts")
    .update({ ...rest, ...(analysis !== undefined ? { analysis: asJson(analysis) } : {}) })
    .eq("user_id", userId)
    .eq("id", id);
  if (error) throw error;
}

export async function upsertAnswer(admin: Db, row: { user_id: string; attempt_id: string; item_id: string; response: unknown }) {
  const { error } = await admin
    .from("test_answers")
    .upsert({ ...row, response: asJson(row.response), answered_at: new Date().toISOString() }, { onConflict: "attempt_id,item_id" });
  if (error) throw error;
}

export async function listAnswers(db: Db, userId: string, attemptId: string): Promise<TestAnswer[]> {
  const { data, error } = await db.from("test_answers").select("*").eq("user_id", userId).eq("attempt_id", attemptId);
  if (error) throw error;
  return data;
}

export async function gradeAnswer(admin: Db, userId: string, id: string, isCorrect: boolean | null, score: number | null) {
  const { error } = await admin.from("test_answers").update({ is_correct: isCorrect, score }).eq("user_id", userId).eq("id", id);
  if (error) throw error;
}

export async function getKeys(admin: Db, exerciseIds: string[]) {
  if (!exerciseIds.length) return [];
  const { data, error } = await admin.from("exercises").select("id, answer_key, explanation").in("id", exerciseIds);
  if (error) throw error;
  return data;
}
