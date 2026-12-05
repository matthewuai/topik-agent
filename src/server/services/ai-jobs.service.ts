import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { completeManualRun } from "@/server/agents/core/run-agent";
import type { ExamAnalyzeOutput } from "@/server/agents/exam/agent";
import type { GrammarExplainOutput } from "@/server/agents/grammar/agent";
import type { PlannerAdjustOutput } from "@/server/agents/planner/agent";
import type { ProgressWeeklyOutput } from "@/server/agents/progress/agent";
import type { ReadingGenerateOutput } from "@/server/agents/reading/agent";
import { agentFor } from "@/server/agents/registry";
import type { VocabEnrichOutput } from "@/server/agents/vocabulary/agent";
import type { WritingGradeOutput } from "@/server/agents/writing/agent";
import type { Db } from "@/server/supabase-types";
import {
  enrichVocabulary,
  insertAiGrammarLesson,
  insertAiPassage,
  insertPersonalMcqs,
} from "@/server/repositories/ai-content.repository";
import { getRun, listRuns, type AgentRun } from "@/server/repositories/agent-runs.repository";
import { getSubmissionByRun, insertFeedback, updateSubmission } from "@/server/repositories/writing.repository";
import { updateWeekTargets } from "@/server/repositories/plan.repository";
import { updateAttempt } from "@/server/repositories/mock.repository";
import { applyWritingScore } from "@/server/services/mock.service";
import { setSnapshotSummary } from "@/server/repositories/progress.repository";

type Level = "topik1_1" | "topik1_2" | "topik2_3" | "topik2_4" | "topik2_5" | "topik2_6";


/** Persists validated output. Called only after Zod + validate() pass. */
async function persist(db: Db, userId: string, run: AgentRun, data: unknown): Promise<void> {
  const admin = createAdminClient();
  const input = run.input as Record<string, unknown>;
  switch (`${run.agent}.${run.task}`) {
    case "writing.grade": {
      const out = data as WritingGradeOutput;
      const sub = await getSubmissionByRun(db, userId, run.id);
      if (!sub) throw new Error("submission for run not found");
      await insertFeedback(admin, {
        submission_id: sub.id,
        user_id: userId,
        score: out.score,
        max_score: out.maxScore,
        rubric: { ...out.rubric, styleIssues_vi: out.styleIssues_vi },
        corrections: out.corrections,
        model_answer: out.modelAnswer_ko,
        confidence: out.confidence,
        agent_run_id: run.id,
      });
      await updateSubmission(admin, userId, sub.id, { status: "succeeded" });
      const snap = sub.prompt_snapshot as { itemId?: string };
      if (sub.test_attempt_id && snap.itemId) await applyWritingScore(db, userId, sub.test_attempt_id, snap.itemId, out.score);
      return;
    }
    case "vocabulary.enrich": {
      const out = data as VocabEnrichOutput;
      for (const item of out.items) {
        await enrichVocabulary(admin, {
          id: item.id,
          meaning_vi: item.meaning_vi,
          hanja: item.hanja,
          examples: item.examples,
          extra: { collocations: item.collocations, confusables: item.confusables, mnemonic_vi: item.mnemonic_vi },
        });
      }
      return;
    }
    case "grammar.explain": {
      const out = data as GrammarExplainOutput;
      const level = input.level as Level;
      const lessonId = await insertAiGrammarLesson(admin, {
        slug: `ai-${String(input.grammarId).slice(0, 8)}-${run.id.slice(0, 8)}`,
        level,
        title_ko: String(input.pattern),
        title_vi: out.meaning_vi,
        body: { kind: "grammar_explain", ...out, practice: undefined },
        agent_run_id: run.id,
        grammar_id: String(input.grammarId),
      });
      await insertPersonalMcqs(admin, { owner_id: userId, agent_run_id: run.id, skill: "grammar", level, lesson_id: lessonId, items: out.practice });
      return;
    }
    case "reading.generate": {
      const out = data as ReadingGenerateOutput;
      const level = input.level as Level;
      const passageId = await insertAiPassage(admin, { level, title: out.title, text_ko: out.passage_ko, agent_run_id: run.id });
      await insertPersonalMcqs(admin, { owner_id: userId, agent_run_id: run.id, skill: "reading", level, passage_id: passageId, items: out.questions });
      return;
    }
    case "planner.adjust_week": {
      const out = data as PlannerAdjustOutput;
      await updateWeekTargets(db, userId, String(input.weekId), out.targets, out.rationale_vi);
      return;
    }
    case "exam.analyze_attempt": {
      const out = data as ExamAnalyzeOutput;
      await updateAttempt(admin, userId, String(input.attemptId), { analysis: out });
      return;
    }
    case "progress.weekly_report": {
      const out = data as ProgressWeeklyOutput;
      const lines = [out.summary_vi, ...out.wins_vi.map((w) => `✓ ${w}`), ...out.focus.map((f) => `→ ${f.skill}: ${f.advice_vi}`)];
      await setSnapshotSummary(admin, userId, "week", String(input.weekStart), lines.join("\n"), run.id);
      return;
    }
    default:
      throw new Error(`no persist handler for ${run.agent}.${run.task}`);
  }
}

export async function submitManualResult(db: Db, userId: string, runId: string, pasted: string) {
  const run = await getRun(db, userId, runId);
  if (!run) return { ok: false as const, error: "not_found" as const };
  const def = agentFor(run.agent, run.task);
  if (!def) return { ok: false as const, error: "not_found" as const };
  return completeManualRun(db, def, userId, runId, pasted, (data, r) => persist(db, userId, r, data));
}

export async function listInbox(db: Db, userId: string) {
  const runs = await listRuns(db, userId, 50);
  return {
    pending: runs.filter((r) => r.status === "awaiting_manual"),
    recent: runs.filter((r) => r.status !== "awaiting_manual"),
  };
}

export { getRun };

export { startJob } from "./ai-start.service";
