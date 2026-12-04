# 02 — System Architecture

Status: **Draft for approval** · Phase 1

## 1. High-level view

```
 Browser (Next.js RSC + client components, shadcn/ui, PWA)
     │  Supabase Auth session (cookies via @supabase/ssr)
     ▼
 Next.js on Vercel
  ├─ app/(app)/*            Server Components: read via RLS-scoped Supabase client
  ├─ app/api/*              Route Handlers: mutations, agent calls, webhooks
  ├─ app/api/cron/*         Cron endpoints (CRON_SECRET-protected)
  └─ src/server/*           Domain services (pure TS, testable)
        ├─ services/        plan, srs, scoring, notifications ...
        ├─ agents/          Orchestrator + 9 agents (prompts in /prompts)
        └─ repositories/    typed DB access (Supabase generated types)
     │                         │
     ▼                         ▼
 Supabase                   Anthropic Claude API
  ├─ Postgres (RLS on all user tables, pg_cron optional)
  ├─ Auth (email magic link / Google)
  └─ Storage (private buckets: audio, writing-images, exports)
```

## 2. Key architectural decisions (ADR summary)

| # | Decision | Why | Alternatives rejected |
|---|---|---|---|
| ADR-1 | **Modular monolith** in one Next.js app with a `src/server` domain layer | One developer, one learner; simplest deploy; domain layer keeps logic testable and framework-free | Separate backend service (overkill), Edge Functions-first (harder to test) |
| ADR-2 | **Server Components read, Route Handlers / Server Actions write** | RSC + RLS-scoped client gives secure reads with no API boilerplate; explicit handlers for mutations, cron and AI | Client-side Supabase writes (bypasses domain validation) |
| ADR-3 | **RLS on every user-owned table**, service-role key only in cron/admin code paths | Defense in depth: a bug in a handler still cannot leak another user's rows | App-level checks only |
| ADR-4 | **Agents = typed functions** `run(input) → output` with Zod in/out schemas, prompts as versioned files | Testable, swappable, cheap to evaluate; no framework lock-in | LangChain/agent frameworks (unneeded abstraction) |
| ADR-5 | **Orchestrator is deterministic code**, not an LLM | Routing by task type is known in advance; avoids cost and nondeterminism. LLM routing only for free-form chat ("Hỏi trợ lý") | LLM router for everything |
| ADR-6 | **Structured outputs via Claude tool-use / JSON schema generated from Zod** (`zod-to-json-schema`), then `schema.safeParse` + domain checks; one automatic repair retry | Guarantees shape; second validation catches semantic errors | Free-text parsing |
| ADR-7 | **Model routing per agent** (Haiku / Sonnet / Opus) + **prompt caching** for static system prompts and syllabus context | Budget control | Single model |
| ADR-8 | **Listening content is curated data, never generated.** Listening Agent only *explains* verified items | Legal + pedagogical integrity (spec §4) | TTS generation |
| ADR-9 | **Long AI jobs are async**: create `agent_runs` row (status `queued`) → process → UI polls/Realtime | Vercel function time limits; resilient retries | Blocking requests |
| ADR-10 | **Scheduling = Vercel Cron dispatcher + idempotent jobs** keyed by `(user_id, job, local_date)` | Cron may double-fire; Hobby plan limits | Per-user cron entries |
| ADR-11 | **FSRS** for vocabulary/grammar review scheduling, implemented in a pure TS module (`ts-fsrs`) | Better retention per minute than SM-2 | SM-2 only |
| ADR-12 | Deterministic scoring for objective questions (MCQ) in code; AI only for writing | Accuracy and cost | AI scoring everything |
| ADR-13 | **Pluggable AI provider**: `api` (Anthropic API key, hard monthly cap) and `manual` (app shows a ready prompt → user runs it in claude.ai with their Pro plan → pastes the JSON back → same Zod + validate pipeline). Per-agent setting; defaults below | User has Claude Pro, which has no API credits. Manual mode keeps the app fully usable at $0; API mode is used only where automation matters | API-only (forces spending), no AI (loses feedback) |
| ADR-14 | **Free-tier infra**: Vercel Hobby (one daily cron) + Supabase Free with `pg_cron` + `pg_net` for hourly dispatch | $0 hosting; daily activity also stops Supabase Free from pausing the project | Vercel Pro ($20/mo) |
| ADR-15 | **Exam format = IBT first**, PBT supported: `mock_tests.format` drives timing, question counts, scoring scale (600 vs 300) and level cutoffs | User registers for TOPIK IBT | PBT only |

## 3. Core flows

### 3.1 Daily plan
1. Cron `daily-plan` (00:30 user TZ, dispatched hourly by Supabase pg_cron; Vercel Hobby cron runs once a day as a backup) → for each active plan, `PlannerService.ensureDay(user, date)`.
2. Deterministic generator builds `daily_tasks` from the current `study_week` targets (6 blocks: vocab 20, grammar 25, listening 25, reading 25, writing 20, review 5) + due SRS cards.
3. Planner Agent (Sonnet) is called **weekly**, not daily, to adjust next week's targets from the Progress Agent's report. Daily generation stays rule-based (cheap, predictable).

### 3.2 Study session
`daily_task` → open lesson/exercise → `study_sessions` row with start/end, minutes, results → updates `vocabulary_reviews` (FSRS), `exercise_attempts` → recompute today's completion.

### 3.3 Writing feedback (Q51–54)
Submit → `writing_submissions(status='pending')` → `agent_runs` job → Writing Agent (Opus) returns rubric scores + corrections + model answer → Zod + domain checks (char count, score ≤ max) → persist `writing_feedback` → notify.

### 3.4 Mock test
Assemble from `mock_tests` (official, verified items only for "scored" mode) → timed attempt (server-stored start time, server-validated deadline) → objective answers scored in code → writing parts scored by Writing Agent → `test_attempts.score_*` → Progress snapshot.

### 3.5 Weekly loop
Sunday cron: Progress Agent → `progress_snapshots` + summary; Planner Agent → next week's adjustments (bounded: ±20 % per skill block); notification "Tuần mới".

## 4. Security
- Supabase Auth (magic link + Google). Middleware refreshes session; `(app)` routes require a user.
- Env vars: `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `VAPID_PRIVATE_KEY` server-only (`import 'server-only'`). Only `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` are public.
- Cron endpoints verify `Authorization: Bearer ${CRON_SECRET}`.
- Storage: private buckets, signed URLs (short TTL) for audio; no public audio links.
- Rate limit agent endpoints per user (DB-backed counter in `agent_runs`) + monthly cost ceiling check before each call.
- Prompt-injection hygiene: user text is passed as delimited data; agents have no tools that write to the DB directly.
- `profiles.role` (`learner` | `admin`) — admin required to verify content and answer keys.

## 5. Model routing (initial)

| Agent | Model | Frequency |
|---|---|---|
| Orchestrator (chat routing only) | claude-haiku-5-5 | on demand |
| Planner | claude-sonnet-5-5 (initial 36-week plan: claude-opus-5-5) | weekly / once |
| Vocabulary | claude-haiku-5-5 | daily batches, cached |
| Grammar | claude-sonnet-5-5 | per lesson, cached |
| Listening (explanations) | claude-sonnet-5-5 | on demand |
| Reading (practice + explanations) | claude-sonnet-5-5 | daily |
| Writing (grading) | claude-opus-5-5 | per submission |
| Exam (analysis of attempts) | claude-sonnet-5-5 | per mock test |
| Progress | claude-sonnet-5-5 | weekly |
| GKS | claude-opus-5-5 | on demand |

**Decision 2026-12-04: user chose manual-only (Claude Pro, US$0).** Every agent defaults to `manual`; no API key is configured and `ai_monthly_cap_usd = 0`. Consequences: (1) nothing AI runs in the background — cron jobs (daily plan, reminders, weekly stats, scoring) are fully rule-based; (2) AI tasks become "AI inbox" items the user runs in claude.ai when convenient (e.g. weekly: progress review + plan adjustment; per submission: writing grading; batched: vocab/grammar enrichment of the next week's items); (3) prompts are written to be self-contained and to fit in one Claude Pro chat. The `api` provider stays in the code path (tested with mocks) so it can be switched on later by adding a key.

~~Previous low-budget profile:~~ daily/automated tasks (vocab enrich in batches, reading generation, weekly progress) use `api` with Haiku/Sonnet; expensive one-off tasks (36-week plan, GKS documents) default to `manual` so they run on the user's Pro plan; writing grading lets the user choose per submission ("Chấm tự động" via API with Sonnet, or "Chấm bằng Claude Pro" via copy-paste). Opus is used through the API only if the user raises the budget. A monthly cap (default **US$5**, set in Settings and also as a spend limit in the Anthropic Console) blocks API calls once reached and falls back to manual mode.

Model IDs live in one config file (`src/server/agents/models.ts`) so they can be changed without touching agents.

## 6. Frontend
- App Router route groups: `(marketing)`, `(auth)`, `(app)`, `(admin)`.
- shadcn/ui + Tailwind; Korean font **Pretendard**; dark mode.
- Every data view has explicit `loading.tsx`, `error.tsx`, and empty-state components.
- Client state minimal (React state + server data); TanStack Query only for polling agent jobs and timers.
- Audio player component enforces "no download" UX (signed URL, `controlsList="nodownload"`) and supports replay counts per TOPIK rules in exam mode.

## 7. Observability & cost
`agent_runs` stores: agent, model, prompt version, input hash, tokens in/out, cache read tokens, cost (USD), latency, status, validation errors. An admin page shows cost per day/agent.
