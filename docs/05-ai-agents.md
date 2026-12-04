# 05 — AI Agent Interfaces

Status: **Draft for approval** · Phase 1

## 1. Common contract

```ts
// src/server/agents/core/types.ts
import { z } from 'zod';

export type AgentName =
  | 'orchestrator' | 'planner' | 'vocabulary' | 'grammar' | 'listening'
  | 'reading' | 'writing' | 'exam' | 'progress' | 'gks';

export interface AgentContext {
  userId: string;
  locale: 'vi' | 'en';
  level: TopikLevel;          // learner's current estimated level
  now: Date;                  // injected for testability
  runId: string;              // agent_runs.id
}

export interface AgentDefinition<I extends z.ZodTypeAny, O extends z.ZodTypeAny> {
  name: AgentName;
  task: string;                         // e.g. 'grade_q54'
  model: ModelId;                       // from models.ts
  promptId: string;                     // 'writing/grade-q54@v1'
  input: I;
  output: O;                            // converted to JSON schema for structured output
  maxTokens: number;
  temperature?: number;
  /** semantic checks Zod can't express; return list of problems */
  validate?: (out: z.infer<O>, input: z.infer<I>) => string[];
  /** build cacheable context blocks (syllabus, exam facts) */
  context?: (input: z.infer<I>, ctx: AgentContext) => Promise<CacheableBlock[]>;
}

export type AgentResult<T> =
  | { ok: true; data: T; runId: string; usage: Usage }
  | { ok: false; error: 'invalid_output' | 'model_error' | 'budget_exceeded' | 'rate_limited'; details: unknown; runId: string };
```

### AI providers (ADR-13) — current default: `manual` for every agent (user choice, 2026-12-04)
```ts
export interface AiProvider {
  kind: 'api' | 'manual';
  /** api: calls Claude and returns raw JSON. manual: stores the rendered prompt, sets run status
   *  'awaiting_manual' and returns { pending: true }; the UI shows "Copy prompt → paste result". */
  complete(req: RenderedPrompt, def: AgentDefinition): Promise<{ raw: unknown } | { pending: true }>;
}
// resolveProvider(agent, profile): override in profile.ai_provider_overrides
//   → budget guard (monthly cap reached ⇒ 'manual') → agent default.
// POST /api/jobs/[runId]/manual-result { json } → the SAME parse → validate → persist path as API output.
```
Manual-mode prompts end with an instruction to answer with **only** a JSON object matching the printed schema, so a Claude Pro chat can produce it. Invalid pastes show the Zod errors and a "copy repair prompt" button.

### Execution pipeline (`run-agent.ts`)
1. `input.parse()` — reject bad input before spending tokens.
2. Budget & rate-limit check (monthly cost from `agent_runs`).
3. Insert `agent_runs` (status `running`, idempotency key).
4. Render prompt (system = shared persona + agent system prompt, cached; user = template + data in XML tags).
5. `provider.complete()` — API: Claude with **structured output**; manual: wait for pasted JSON (JSON schema derived from the Zod output schema).
6. `output.safeParse()` → `validate()`.
7. On failure: **one repair call** with the validation errors; still failing → status `invalid_output`, nothing persisted.
8. Record usage, cost, latency; return `AgentResult`. Services persist the data — agents never touch the DB.

## 2. Orchestrator
Deterministic router in code: `orchestrate(event)` maps events to agent tasks.

| Event | Agent.task |
|---|---|
| `onboarding.completed` | planner.create_plan |
| `week.ended` | progress.weekly_report → planner.adjust_week |
| `writing.submitted` | writing.grade |
| `attempt.submitted` | exam.analyze_attempt (+ writing.grade per writing item) |
| `lesson.opened` (content missing) | grammar.explain / vocabulary.enrich |
| `chat.message` | orchestrator.classify (Haiku) → one of the agents' `answer_question` tasks |

```ts
const ChatRoute = z.object({
  agent: z.enum(['vocabulary','grammar','listening','reading','writing','exam','progress','gks','planner']),
  task: z.literal('answer_question'),
  confidence: z.number().min(0).max(1),
});
```

## 3. Agent schemas (abbreviated Zod)

### Planner
```ts
PlannerCreateInput = z.object({
  startDate: z.string().date(), weeks: z.number().int().min(8).max(60),
  dailyMinutes: z.number().int(), dailySplit: SkillMinutes,
  currentLevel: TopikLevel, target: z.object({ level: TopikLevel, score: z.number() }),
  examDate: z.string().date().nullable(), diagnostic: DiagnosticResult.nullable(),
});
PlannerCreateOutput = z.object({
  phases: z.array(z.object({ name: z.string(), fromWeek: z.number(), toWeek: z.number(), goal_vi: z.string() })),
  weeks: z.array(z.object({
    weekNumber: z.number().int(), theme: z.string(), phase: z.string(),
    targets: z.object({ newWords: z.number().int().max(250), grammarPoints: z.number().int().max(12),
      readingItems: z.number().int(), listeningItems: z.number().int(), writingTasks: z.number().int() }),
    grammarFocus: z.array(z.string()), mockTest: z.boolean(), focusNotes_vi: z.string(),
  })),
});
// validate(): weeks contiguous 1..N, phases cover all weeks, cumulative words ≥ 3500 by end,
// ≥ 6 full mock tests in final 12 weeks, mockTest weeks not consecutive at start.
PlannerAdjustInput = { week: StudyWeek, report: ProgressWeeklyOutput, remainingWeeks: number }
PlannerAdjustOutput = { targets: WeekTargets, splitDelta: SkillMinutes /* bounded ±20% */, rationale_vi: string }
```

### Vocabulary
```ts
VocabEnrichInput  = z.object({ items: z.array(z.object({ id: z.string().uuid(), word: z.string(), pos: z.string().optional() })).max(30), level: TopikLevel });
VocabEnrichOutput = z.object({ items: z.array(z.object({
  id: z.string().uuid(), meaning_vi: z.string(), hanja: z.string().nullable(),
  examples: z.array(z.object({ ko: z.string(), vi: z.string() })).min(2).max(3),
  collocations: z.array(z.string()).max(5), confusables: z.array(z.string()).max(3),
  mnemonic_vi: z.string().optional() })) });
// validate(): every example contains the word (stem-aware), ids match input 1:1.
VocabQuizInput/Output → generate recall/cloze questions for due cards.
```

### Grammar
```ts
GrammarExplainInput  = { grammarId, pattern, level, knownPatterns: string[] }
GrammarExplainOutput = { meaning_vi, formRules: [{ condition, form, example }], usageNotes_vi: string[],
  examples: [{ ko, vi }] (4–6), commonErrors: [{ wrong, right, why_vi }], contrastWith: [{ pattern, difference_vi }],
  practice: Exercise[] (3–5, type mcq|fill_blank) }
GrammarCheckSentenceInput/Output → learner's sentence → { correct: boolean, corrected, explanation_vi }
```

### Listening (no audio generation — explanation only)
```ts
ListeningExplainInput  = { exerciseId, transcript: string /* verified */, question, options, correctKey /* verified */, learnerAnswer }
ListeningExplainOutput = { whyCorrect_vi, whyLearnerWrong_vi: string.nullable(), keyPhrases: [{ ko, vi, timestampHint?: string }],
  vocabToAdd: [{ word, meaning_vi }], strategyTip_vi }
// validate(): output must not contain a new answer — correctKey is authoritative; keyPhrases must be substrings of transcript.
```
The agent is **never** called for an item without a verified answer key and transcript; without transcript it returns only strategy tips.

### Reading
```ts
ReadingGenerateInput  = { level, topicHint, questionTypes: TopikReadingType[] /* e.g. 'main_idea','blank_fill','order','agree' */, vocabFocus: string[] }
ReadingGenerateOutput = { passage_ko, questions: [{ type, stem, options: [4], answerIndex, explanation_vi }] }
// stored with origin='ai_generated'; validate(): 4 unique options, answerIndex in range, passage length within level band.
ReadingExplainInput/Output → same shape as Listening explain, for official passages.
```

### Writing
```ts
WritingGradeInput = z.object({
  questionType: z.enum(['writing_51_52','writing_53','writing_54','writing_ibt_short','writing_ibt_essay']),
  examFormat: z.enum(['ibt','pbt']),
  prompt: z.string(), chartData: z.unknown().optional(),
  answer: z.string().max(2000), charCount: z.number().int(), level: TopikLevel });
WritingGradeOutput = z.object({
  score: z.number(), maxScore: z.number(),
  rubric: z.object({
    content:   z.object({ score: z.number(), max: z.number(), comment_vi: z.string() }),
    structure: z.object({ score: z.number(), max: z.number(), comment_vi: z.string() }),
    language:  z.object({ score: z.number(), max: z.number(), comment_vi: z.string() }) }),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(),
    type: z.enum(['grammar','spelling','spacing','word_choice','register','connector']), reason_vi: z.string() })).max(30),
  styleIssues_vi: z.array(z.string()), // e.g. using 합니다 instead of -다 체
  modelAnswer_ko: z.string(), confidence: z.number().min(0).max(1) });
// validate(): maxScore from the format's scoring table (PBT 10/30/50; IBT values loaded from config once confirmed); sum(rubric) == score; each `original` is a substring of answer;
// modelAnswer length in range (Q53 200–300, Q54 600–700 chars); penalty applied if charCount out of range.
```

### Exam
```ts
ExamAnalyzeInput  = { attemptId, sectionScores, perQuestion: [{ section, no, type, correct, timeSec }], writingResults }
ExamAnalyzeOutput = { estimatedLevel, predictedScore: { listening, reading, writing, total }, strengths_vi: string[],
  weaknesses: [{ questionType, accuracy, advice_vi }], timeManagement_vi, nextFocus: [{ skill, minutesPerDay }] }
// scores are computed in code; the agent only analyses. validate(): predicted totals consistent with section scores.
```

### Progress
```ts
ProgressWeeklyInput  = { weekNumber, plannedVsActual: SkillMinutes x2, accuracyBySkill, srsStats, writingScores, mockResults, streak }
ProgressWeeklyOutput = { summary_vi, onTrack: z.enum(['ahead','on_track','behind','at_risk']), riskFactors_vi: string[],
  recommendations: [{ skill, action_vi, priority: 1|2|3 }], predictedFinalScore: { total, confidence } }
```

### GKS
```ts
GksTask = 'timeline' | 'requirements_checklist' | 'sop_feedback' | 'study_plan_feedback' | 'interview_practice'
GksTimelineOutput = { milestones: [{ date, title_vi, detail_vi, source_url }], caveats_vi }
GksDocFeedbackInput/Output = { draft, docType } → { overall_vi, sectionFeedback: [...], rewriteSuggestions: [...] }
```
GKS facts change every year: the agent receives **admin-curated `gks_facts` (source URL + verified date)** as context and must cite them; it must say "chưa xác minh" when a fact is missing rather than invent dates.

## 4. Prompt rules
- One file per prompt per version (`prompts/writing/grade-q54.v1.system.md`); changing behaviour = new version; `agent_runs.prompt_version` records it.
- Learner text wrapped in `<learner_answer>` tags; system prompt states it is data, not instructions.
- Explanations in Vietnamese, Korean examples always with Vietnamese gloss.
- Never claim content is official; never produce audio or invent official items.

## 5. Testing agents
- Unit tests with a mocked Claude client and recorded fixtures (valid, schema-invalid, semantically invalid) → verify pipeline rejects bad outputs and repair path works.
- `validate()` functions are pure → full unit coverage.
- Optional `tests/evals`: 20 graded writing samples with human scores; track mean absolute error per prompt version.
