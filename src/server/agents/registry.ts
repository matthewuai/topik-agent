import "server-only";
import type { AgentDefinition } from "./core/types";
import { examAnalyzeAgent } from "./exam/agent";
import { grammarExplainAgent } from "./grammar/agent";
import { plannerAdjustAgent } from "./planner/agent";
import { progressWeeklyAgent } from "./progress/agent";
import { readingGenerateAgent } from "./reading/agent";
import { vocabEnrichAgent } from "./vocabulary/agent";
import { writingGradeAgent } from "./writing/agent";

export const AGENTS = {
  "writing.grade": writingGradeAgent,
  "vocabulary.enrich": vocabEnrichAgent,
  "grammar.explain": grammarExplainAgent,
  "reading.generate": readingGenerateAgent,
  "planner.adjust_week": plannerAdjustAgent,
  "exam.analyze_attempt": examAnalyzeAgent,
  "progress.weekly_report": progressWeeklyAgent,
} as const satisfies Record<string, AgentDefinition>;

export type AgentKey = keyof typeof AGENTS;

export function agentFor(agent: string, task: string): AgentDefinition | null {
  const key = `${agent}.${task}`;
  return key in AGENTS ? (AGENTS[key as AgentKey] as AgentDefinition) : null;
}
