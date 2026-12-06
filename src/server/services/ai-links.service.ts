import "server-only";
import type { Db } from "@/server/supabase-types";
import type { AgentRun } from "@/server/repositories/agent-runs.repository";
import { getGrammarById } from "@/server/repositories/content.repository";
import { getSubmissionByRun } from "@/server/repositories/writing.repository";

/** Where to send the learner after a run succeeds. */
export async function doneHrefForRun(db: Db, userId: string, run: AgentRun): Promise<string> {
  const input = (run.input ?? {}) as Record<string, unknown>;
  switch (`${run.agent}.${run.task}`) {
    case "writing.grade": {
      const sub = await getSubmissionByRun(db, userId, run.id);
      return sub ? `/writing/${sub.id}` : "/writing";
    }
    case "grammar.explain": {
      const g = await getGrammarById(db, String(input.grammarId));
      return g ? `/grammar/${g.slug}` : "/grammar";
    }
    case "reading.generate":
      return "/reading";
    case "vocabulary.enrich":
      return "/vocabulary";
    case "exam.analyze_attempt":
      return `/mock-tests/result/${String(input.attemptId)}`;
    case "planner.adjust_week":
      return "/today";
    case "progress.weekly_report":
      return "/progress";
    default:
      return "/ai";
  }
}
