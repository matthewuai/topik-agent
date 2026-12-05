# ADR-19: Week 4 agent core with the manual (Claude Pro) provider

Date: 2026-12-05 · Status: accepted

1. **Pipeline** (`server/agents/core`): `startAgentRun` parses input with Zod, renders the prompt and records an
   `agent_runs` row as `awaiting_manual` with the full prompt; `completeManualRun` runs the pasted reply through
   `validateAgentOutput` (JSON extraction → Zod → `validate()`), then the service's persist callback, then marks the
   run `succeeded`. **Invalid output is never persisted.** Manual mode allows the first paste plus **one repair paste**
   (a generated repair prompt lists the errors); after that the run is `invalid_output`.
2. **Provider**: `resolveProvider` keeps every agent on `manual` unless an override asks for `api` *and* a key exists
   *and* the monthly cap is not reached. With cap 0 and no key, no API call path exists yet; `cost.ts` has no prices
   until the api provider is enabled (avoids invented numbers).
3. **Prompts** live in `prompts/<agent>/<task>.v1.{system,user}.md` plus `_shared/` (persona, TOPIK facts, JSON
   answer rules with the JSON Schema generated from the Zod output schema, repair prompt). Learner data is JSON
   inside `<input>` tags. `next.config.ts` traces `prompts/**` into every server function for Vercel.
4. **Agents shipped**: `writing.grade`, `vocabulary.enrich`, `grammar.explain`, `reading.generate`,
   `planner.adjust_week`. Planner *create* stays rule-based (ADR-18); reading/listening *explain* follow later.
5. **Persistence of AI output** (service role, always `agent_run_id`): writing → `writing_feedback`; grammar → an
   `ai_generated` lesson linked to the grammar point + personal MCQs (`owner_id` = learner); reading →
   `ai_generated` passage + personal MCQs; vocabulary → examples on the catalog word, tagged `ai_enriched`;
   planner → next week's `study_weeks.targets` (each target bounded ±20 %, min ±1).
6. **Writing scale**: PBT values (51–52: 10, 53: 30, 54: 50). IBT short/essay reuse 30/50 *provisionally* until the
   official IBT writing scale is confirmed; `MAX_SCORE` in `domain/char-count.ts` is the single place to change it.
   Character counts follow 원고지 rules (every grapheme and space, not newlines).
7. **No job polling** in manual mode: the inbox (`/ai`) lists pending runs; the orchestrator (`agents/orchestrator.ts`)
   is a pure event → agent-task router used by services.
