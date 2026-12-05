import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_SCORE, countChars } from "@/server/domain/char-count";
import type { Db } from "@/server/supabase-types";
import type { Profile } from "@/server/repositories/profile.repository";
import { getFeedback, getSubmission, insertSubmission, listSubmissions, updateSubmission } from "@/server/repositories/writing.repository";
import { startJob } from "@/server/services/ai-start.service";

type WritingType = keyof typeof MAX_SCORE;

/** Saves the learner's text, then queues writing.grade (manual: prompt goes to the AI inbox). */
export async function submitWriting(
  db: Db,
  userId: string,
  profile: Pick<Profile, "exam_format" | "current_level">,
  form: { questionType: WritingType; prompt: string; answer: string; timeSpentSec?: number | null },
) {
  const charCount = countChars(form.answer);
  const sub = await insertSubmission(db, {
    user_id: userId,
    question_type: form.questionType,
    prompt_snapshot: { text: form.prompt },
    text_ko: form.answer,
    char_count: charCount,
    time_spent_sec: form.timeSpentSec ?? null,
  });
  const started = await startJob(
    userId,
    "writing.grade",
    {
      questionType: form.questionType,
      examFormat: profile.exam_format,
      prompt: form.prompt,
      answer: form.answer,
      charCount,
      maxScore: MAX_SCORE[form.questionType],
      level: profile.current_level,
    },
    `writing:${sub.id}`,
  );
  if (!started.ok) throw new Error(`writing.grade input rejected: ${started.details.join("; ")}`);
  await updateSubmission(createAdminClient(), userId, sub.id, { status: "awaiting_manual", agent_run_id: started.run.id });
  return { submissionId: sub.id, runId: started.run.id };
}

export async function getWritingResult(db: Db, userId: string, submissionId: string) {
  const sub = await getSubmission(db, userId, submissionId);
  if (!sub) return null;
  return { submission: sub, feedback: await getFeedback(db, userId, submissionId) };
}

export { listSubmissions };
