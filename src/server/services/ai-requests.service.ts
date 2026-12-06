import "server-only";
import { addDays, studyDate } from "@/lib/dates";
import type { AgentRequest } from "@/schemas/ai";
import type { WeekTargets } from "@/server/domain/plan-generator";
import type { Db } from "@/server/supabase-types";
import { getVocabularyByIds, listGrammar } from "@/server/repositories/content.repository";
import { getActivePlan, listPlanWeeks } from "@/server/repositories/plan.repository";
import type { Profile } from "@/server/repositories/profile.repository";
import { listSessionsSince } from "@/server/repositories/sessions.repository";
import { listCardedGrammarIds, listCardedVocabularyIds } from "@/server/repositories/srs.repository";
import { listTasksBetween, listAttemptsSince, countReviewsSince } from "@/server/repositories/stats.repository";
import { startJob } from "@/server/services/ai-start.service";

export type RequestResult = { ok: true; runId: string } | { ok: false; reason: string };

/** Builds the agent input from the learner's data and starts a manual run. */
export async function requestAgentTask(db: Db, userId: string, profile: Profile, req: AgentRequest, now = new Date()): Promise<RequestResult> {
  switch (req.task) {
    case "grammar.explain": {
      const all = await listGrammar(db);
      const point = all.find((g) => g.id === req.grammarId);
      if (!point) return { ok: false, reason: "not_found" };
      const carded = await listCardedGrammarIds(db, userId);
      const known = all.filter((g) => carded.has(g.id) && g.id !== point.id).map((g) => g.pattern);
      return started(
        await startJob(userId, "grammar.explain", {
          grammarId: point.id,
          pattern: point.pattern,
          meaning_vi: point.meaning_vi,
          level: point.level,
          knownPatterns: known.slice(0, 100),
        }),
      );
    }
    case "vocabulary.enrich": {
      const ids = [...(await listCardedVocabularyIds(db, userId))];
      const words = (await getVocabularyByIds(db, ids))
        .filter((v) => !(Array.isArray(v.examples) && v.examples.length >= 2))
        .slice(0, 20);
      if (words.length === 0) return { ok: false, reason: "nothing_to_enrich" };
      return started(
        await startJob(userId, "vocabulary.enrich", {
          items: words.map((w) => ({ id: w.id, word: w.word, pos: w.pos })),
          level: profile.current_level,
        }),
      );
    }
    case "reading.generate":
      return started(
        await startJob(userId, "reading.generate", {
          level: profile.current_level,
          topicHint: req.topicHint,
          questionCount: req.questionCount,
          vocabFocus: [],
        }),
      );
    case "planner.adjust_week": {
      const plan = await getActivePlan(db, userId);
      if (!plan) return { ok: false, reason: "no_plan" };
      const weeks = await listPlanWeeks(db, userId, plan.id);
      const today = studyDate(now, profile.timezone);
      const next = weeks.find((w) => w.start_date > today);
      if (!next) return { ok: false, reason: "no_next_week" };
      const from = addDays(today, -7);
      const [tasks, sessions, attempts, reviews] = await Promise.all([
        listTasksBetween(db, userId, from, today),
        listSessionsSince(db, userId, `${from}T00:00:00Z`),
        listAttemptsSince(db, userId, `${from}T00:00:00Z`),
        countReviewsSince(db, userId, `${from}T00:00:00Z`),
      ]);
      const planned: Record<string, number> = {};
      for (const t of tasks) planned[t.skill] = (planned[t.skill] ?? 0) + t.planned_minutes;
      const actual: Record<string, number> = {};
      for (const s of sessions) actual[s.skill] = Math.round(((actual[s.skill] ?? 0) * 60 + s.active_seconds) / 60);
      const acc: Record<string, number | null> = {};
      const bySkill = new Map<string, { n: number; ok: number }>();
      for (const a of attempts) {
        const k = a.skill;
        const cur = bySkill.get(k) ?? { n: 0, ok: 0 };
        bySkill.set(k, { n: cur.n + 1, ok: cur.ok + (a.is_correct ? 1 : 0) });
      }
      for (const [k, v] of bySkill) acc[k] = v.n ? v.ok / v.n : null;
      const t = next.targets as unknown as WeekTargets;
      return started(
        await startJob(userId, "planner.adjust_week", {
          weekId: next.id,
          weekNumber: next.week_number,
          remainingWeeks: weeks.filter((w) => w.start_date > today).length,
          nextWeekTargets: {
            new_words: t.new_words,
            grammar_points: t.grammar_points,
            reading_items: t.reading_items,
            listening_items: t.listening_items,
            writing_tasks: t.writing_tasks,
          },
          lastWeek: {
            plannedMinutes: planned,
            actualMinutes: actual,
            accuracyBySkill: acc,
            reviews: reviews.total,
            lapses: reviews.again,
            tasksDone: tasks.filter((x) => x.status === "done").length,
            tasksTotal: tasks.length,
          },
        }),
      );
    }
  }
}

function started(r: Awaited<ReturnType<typeof startJob>>): RequestResult {
  return r.ok ? { ok: true, runId: r.run.id } : { ok: false, reason: "invalid_input" };
}
