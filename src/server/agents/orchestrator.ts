import "server-only";
import type { AgentKey } from "./registry";

// Deterministic event → agent-task router (no AI). Services call this to decide which run(s)
// to start; in manual mode each run lands in the AI inbox.
export type AppEvent =
  | { type: "writing.submitted"; submissionId: string }
  | { type: "week.ended"; weekNumber: number }
  | { type: "lesson.opened"; grammarId: string; hasAiLesson: boolean }
  | { type: "vocabulary.missing_examples"; vocabularyIds: string[] }
  | { type: "attempt.submitted"; attemptId: string; writingItems: number };

export function route(event: AppEvent): AgentKey[] {
  switch (event.type) {
    case "writing.submitted":
      return ["writing.grade"];
    case "week.ended":
      return ["planner.adjust_week"];
    case "lesson.opened":
      return event.hasAiLesson ? [] : ["grammar.explain"];
    case "vocabulary.missing_examples":
      return event.vocabularyIds.length ? ["vocabulary.enrich"] : [];
    case "attempt.submitted":
      return [...Array.from({ length: event.writingItems }, () => "writing.grade" as const), "exam.analyze_attempt"];
  }
}
