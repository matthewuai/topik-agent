import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_SCORE, countChars } from "@/server/domain/char-count";
import { answerKeySchema, grade, responseSchema } from "@/server/domain/scoring";
import { deadlineFor, estimateLevel, isOpen, scaledTotal, sectionScores, type Format, type Section } from "@/server/domain/topik-scoring";
import type { Db } from "@/server/supabase-types";
import { getPassagesByIds } from "@/server/repositories/content.repository";
import {
  getAttempt,
  getKeys,
  getMockTest,
  gradeAnswer,
  insertAttempt,
  listAnswers,
  listAttempts,
  listItems,
  listMockTests,
  updateAttempt,
  upsertAnswer,
  type ItemWithExercise,
} from "@/server/repositories/mock.repository";
import type { Profile } from "@/server/repositories/profile.repository";
import { insertSubmission, updateSubmission } from "@/server/repositories/writing.repository";
import { startJob } from "@/server/services/ai-start.service";

const WRITING = new Set(["writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"]);
type SectionCfg = { skill: Section; minutes: number };

export function parseSections(v: unknown): SectionCfg[] {
  return Array.isArray(v)
    ? v.flatMap((s) => (s && typeof s === "object" && "skill" in s && "minutes" in s ? [{ skill: String(s.skill) as Section, minutes: Number(s.minutes) }] : []))
    : [];
}

export const listPublishedTests = (db: Db) => listMockTests(db, true);
export { listAttempts };

export async function startAttempt(db: Db, userId: string, mockTestId: string, now = new Date()) {
  const test = await getMockTest(db, mockTestId);
  if (!test || test.status !== "published") return null;
  const existing = (await listAttempts(db, userId, 50)).find(
    (a) => a.mock_test_id === mockTestId && isOpen(a.status, new Date(a.deadline_at), now),
  );
  if (existing) return existing;
  return insertAttempt(createAdminClient(), {
    user_id: userId,
    mock_test_id: mockTestId,
    deadline_at: deadlineFor(now, parseSections(test.sections)).toISOString(),
  });
}

export async function getAttemptView(db: Db, userId: string, attemptId: string, now = new Date()) {
  const attempt = await getAttempt(db, userId, attemptId);
  if (!attempt) return null;
  const [test, items, answers] = await Promise.all([
    getMockTest(db, attempt.mock_test_id),
    listItems(db, attempt.mock_test_id),
    listAnswers(db, userId, attemptId),
  ]);
  if (!test) return null;
  const passageIds = [...new Set(items.flatMap((i) => (i.exercises?.passage_id ? [i.exercises.passage_id] : [])))];
  const passages = new Map((await getPassagesByIds(db, passageIds)).map((p) => [p.id, p.text_ko]));
  const remainingSec = Math.max(0, Math.floor((new Date(attempt.deadline_at).getTime() - now.getTime()) / 1000));
  return { attempt, test, items, answers, passages, remainingSec, open: isOpen(attempt.status, new Date(attempt.deadline_at), now) };
}

function validResponse(item: ItemWithExercise, response: unknown): boolean {
  const type = item.exercises?.type ?? "";
  if (WRITING.has(type)) {
    const r = response as { text?: unknown };
    return typeof r?.text === "string" && r.text.length <= 2000;
  }
  return responseSchema.safeParse(response).success;
}

export type SaveResult = "saved" | "closed" | "not_found" | "invalid";

/** Autosave of one answer. Rejected after the server deadline or once submitted. */
export async function saveAnswer(db: Db, userId: string, attemptId: string, itemId: string, response: unknown, now = new Date()): Promise<SaveResult> {
  const attempt = await getAttempt(db, userId, attemptId);
  if (!attempt) return "not_found";
  if (!isOpen(attempt.status, new Date(attempt.deadline_at), now)) return "closed";
  const item = (await listItems(db, attempt.mock_test_id)).find((i) => i.id === itemId);
  if (!item) return "not_found";
  if (!validResponse(item, response)) return "invalid";
  await upsertAnswer(createAdminClient(), { user_id: userId, attempt_id: attemptId, item_id: itemId, response });
  return "saved";
}

async function recomputeScores(admin: Db, db: Db, userId: string, attemptId: string, format: Format) {
  const attempt = await getAttempt(db, userId, attemptId);
  if (!attempt) return;
  const [items, answers] = await Promise.all([listItems(db, attempt.mock_test_id), listAnswers(db, userId, attemptId)]);
  const byItem = new Map(answers.map((a) => [a.item_id, a]));
  const s = sectionScores(
    items.map((i) => {
      const a = byItem.get(i.id);
      const isWriting = WRITING.has(i.exercises?.type ?? "");
      const earned = a?.score != null ? Number(a.score) : isWriting && a?.response && (a.response as { text?: string }).text?.trim() ? null : 0;
      return { section: i.section as Section, points: Number(i.points), earned };
    }),
  );
  const earned = s.listening.earned + s.reading.earned + s.writing.earned;
  const max = s.listening.max + s.reading.max + s.writing.max;
  const pending = s.writing.pending > 0;
  const scaled = scaledTotal(earned, max, format);
  await updateAttempt(admin, userId, attemptId, {
    score_listening: s.listening.max ? s.listening.earned : null,
    score_reading: s.reading.max ? s.reading.earned : null,
    score_writing: s.writing.max && !pending ? s.writing.earned : null,
    score_total: pending ? null : scaled,
    estimated_level: pending ? null : estimateLevel(scaled, format),
    status: pending ? "submitted" : "graded",
  });
  return { sections: s, scaled, pending };
}

/** Grades objective items in code, queues writing items for AI grading, then the exam analysis. */
export async function submitAttempt(db: Db, userId: string, profile: Pick<Profile, "current_level">, attemptId: string, now = new Date()) {
  const attempt = await getAttempt(db, userId, attemptId);
  if (!attempt) return null;
  if (attempt.status !== "in_progress") return { attemptId, alreadySubmitted: true };
  const test = await getMockTest(db, attempt.mock_test_id);
  if (!test) return null;
  const format = test.format as Format;
  const admin = createAdminClient();
  const [items, answers] = await Promise.all([listItems(db, attempt.mock_test_id), listAnswers(db, userId, attemptId)]);
  const keys = new Map((await getKeys(admin, items.flatMap((i) => (i.exercises ? [i.exercises.id] : [])))).map((k) => [k.id, k]));
  const byItem = new Map(answers.map((a) => [a.item_id, a]));
  const perQuestion: { section: Section; no: number | null; type: string; correct: boolean | null }[] = [];

  await updateAttempt(admin, userId, attemptId, { status: "submitted", submitted_at: now.toISOString() });

  for (const item of items) {
    const ex = item.exercises;
    if (!ex) continue;
    const ans = byItem.get(item.id);
    if (WRITING.has(ex.type)) {
      const text = (ans?.response as { text?: string } | undefined)?.text?.trim() ?? "";
      perQuestion.push({ section: item.section as Section, no: ex.topik_question_no, type: ex.type, correct: null });
      if (!ans || !text) {
        if (ans) await gradeAnswer(admin, userId, ans.id, false, 0);
        continue;
      }
      const type = ex.type as keyof typeof MAX_SCORE;
      const promptText = (ex.prompt as { text?: string }).text ?? "";
      const sub = await insertSubmission(db, {
        user_id: userId,
        question_type: type,
        prompt_snapshot: { text: promptText, attemptId, itemId: item.id },
        text_ko: text,
        char_count: countChars(text),
        time_spent_sec: null,
      });
      const run = await startJob(
        userId,
        "writing.grade",
        {
          questionType: type,
          examFormat: format,
          prompt: promptText.length >= 5 ? promptText : `${promptText} (TOPIK)`,
          answer: text,
          charCount: countChars(text),
          maxScore: Number(item.points),
          level: profile.current_level,
        },
        `writing:${sub.id}`,
      );
      await updateSubmission(admin, userId, sub.id, {
        test_attempt_id: attemptId,
        exercise_id: ex.id,
        ...(run.ok ? { status: "awaiting_manual" as const, agent_run_id: run.run.id } : {}),
      });
      continue;
    }
    const key = answerKeySchema.safeParse(keys.get(ex.id)?.answer_key);
    const resp = responseSchema.safeParse(ans?.response);
    const result = key.success && resp.success ? grade(key.data, resp.data, Number(item.points)) : { isCorrect: false, score: 0 };
    perQuestion.push({ section: item.section as Section, no: ex.topik_question_no, type: ex.type, correct: result.isCorrect });
    if (ans) await gradeAnswer(admin, userId, ans.id, result.isCorrect, result.score);
  }

  const scores = await recomputeScores(admin, db, userId, attemptId, format);
  if (scores) {
    const used = Math.min(
      (now.getTime() - new Date(attempt.started_at).getTime()) / 60_000,
      (new Date(attempt.deadline_at).getTime() - new Date(attempt.started_at).getTime()) / 60_000,
    );
    const analysis = await startJob(
      userId,
      "exam.analyze_attempt",
      {
        attemptId,
        format,
        scaledTotal: scores.scaled,
        sections: {
          listening: { earned: scores.sections.listening.earned, max: scores.sections.listening.max },
          reading: { earned: scores.sections.reading.earned, max: scores.sections.reading.max },
          writing: { earned: scores.sections.writing.earned, max: scores.sections.writing.max },
        },
        perQuestion,
        minutesUsed: Math.max(0, Math.round(used)),
        minutesAllowed: parseSections(test.sections).reduce((a, s) => a + s.minutes, 0),
      },
      `exam:${attemptId}`,
    );
    if (analysis.ok) await updateAttempt(admin, userId, attemptId, { agent_run_id: analysis.run.id });
  }
  return { attemptId, alreadySubmitted: false };
}

/** Called after a writing item from a mock test is graded. */
export async function applyWritingScore(db: Db, userId: string, attemptId: string, itemId: string, score: number) {
  const admin = createAdminClient();
  const attempt = await getAttempt(db, userId, attemptId);
  if (!attempt) return;
  const test = await getMockTest(db, attempt.mock_test_id);
  const ans = (await listAnswers(db, userId, attemptId)).find((a) => a.item_id === itemId);
  if (!ans || !test) return;
  await gradeAnswer(admin, userId, ans.id, null, score);
  await recomputeScores(admin, db, userId, attemptId, test.format as Format);
}
