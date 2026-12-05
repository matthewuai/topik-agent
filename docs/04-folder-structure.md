# 04 — Repository Folder Structure

```
topik-agent/
├─ CLAUDE.md                     # rules for AI-assisted development
├─ README.md
├─ .env.example                  # names only, never values
├─ package.json / pnpm-lock.yaml
├─ tsconfig.json                 # "strict": true, "noUncheckedIndexedAccess": true
├─ next.config.ts · tailwind.config.ts · components.json (shadcn)
├─ vercel.json                   # cron definitions
├─ vitest.config.ts · playwright.config.ts
│
├─ docs/                         # these documents; updated each milestone
│  ├─ 01-requirements-analysis.md … 08-*.md
│  └─ adr/                       # one file per new architectural decision
│
├─ prompts/                      # ALL prompt text lives here, versioned
│  ├─ _shared/
│  │  ├─ persona.md              # tutor persona, Vietnamese explanations
│  │  └─ topik-facts.md          # exam format reference (cached context)
│  ├─ planner/   v1.system.md  v1.user.hbs
│  ├─ vocabulary/ grammar/ listening/ reading/ writing/ exam/ progress/ gks/ orchestrator/
│  └─ README.md                  # versioning rules
│
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/                # 0001_enums.sql, 0002_users.sql, 0003_content.sql, ...
│  ├─ seed/                      # seed SQL + CSV (vocab, grammar)
│  └─ tests/                     # pgTAP RLS tests
│
├─ messages/ (vi.json, en.json)  # i18n UI strings (next-intl)
│
├─ public/                       # icons, manifest.webmanifest, sw.js (push)
│
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/page.tsx
│  │  ├─ (auth)/login/ · auth/callback/route.ts
│  │  ├─ (app)/   (+ jobs/[runId]/manual — copy prompt / paste JSON screen)
│  │  │  ├─ layout.tsx           # authenticated shell + nav
│  │  │  ├─ today/               # daily plan dashboard (home)
│  │  │  ├─ vocabulary/  (review/, browse/)
│  │  │  ├─ grammar/[slug]/
│  │  │  ├─ listening/[id]/
│  │  │  ├─ reading/[id]/
│  │  │  ├─ writing/ (new/, [submissionId]/)
│  │  │  ├─ mock-tests/ ([testId]/, attempt/[attemptId]/, result/[attemptId]/)
│  │  │  ├─ progress/
│  │  │  ├─ gks/
│  │  │  ├─ notifications/
│  │  │  └─ settings/
│  │  ├─ (admin)/admin/ (content/, audio/, answer-keys/, agent-runs/)
│  │  └─ api/
│  │     ├─ agents/[agent]/route.ts      # POST → enqueue/run agent task
│  │     ├─ jobs/[runId]/route.ts        # GET job status
│  │     ├─ reviews/route.ts             # SRS ratings
│  │     ├─ sessions/route.ts
│  │     ├─ writing/route.ts
│  │     ├─ attempts/[id]/(answer|submit)/route.ts
│  │     ├─ audio/[id]/signed-url/route.ts
│  │     ├─ push/subscribe/route.ts
│  │     └─ cron/ (dispatch|daily-plan|reminders|weekly-review|process-jobs)/route.ts
│  │
│  ├─ components/
│  │  ├─ ui/                     # shadcn primitives (generated)
│  │  ├─ common/                 # EmptyState, ErrorState, LoadingSkeleton, PageHeader
│  │  ├─ study/                  # TaskCard, Timer, SkillBadge, Flashcard
│  │  ├─ exercise/               # McqQuestion, FillBlank, AnswerFeedback
│  │  ├─ audio/                  # SecureAudioPlayer, TranscriptToggle
│  │  ├─ writing/                # WonGoJiEditor (원고지 char grid), CharCounter, FeedbackView
│  │  ├─ exam/                   # ExamTimer, QuestionNavigator, SectionIntro
│  │  └─ charts/                 # ProgressChart, SkillRadar
│  │
│  ├─ lib/
│  │  ├─ supabase/ (server.ts, client.ts, admin.ts[server-only], middleware.ts)
│  │  ├─ env.ts                  # Zod-validated env
│  │  ├─ dates.ts                # user-TZ day helpers
│  │  └─ utils.ts
│  │
│  ├─ server/                    # 'server-only' domain layer, framework-agnostic where possible
│  │  ├─ agents/
│  │  │  ├─ core/ (types.ts, run-agent.ts, claude-client.ts, prompt-loader.ts, cost.ts, repair.ts)
│  │  │  ├─ models.ts            # model routing table
│  │  │  ├─ orchestrator.ts
│  │  │  └─ planner/ vocabulary/ grammar/ listening/ reading/ writing/ exam/ progress/ gks/
│  │  │       ├─ schema.ts       # Zod input/output
│  │  │       ├─ agent.ts        # definition (model, prompt id, schemas, validators)
│  │  │       └─ agent.test.ts
│  │  ├─ services/ (plan.service.ts, daily-tasks.service.ts, srs.service.ts, scoring.service.ts,
│  │  │             writing.service.ts, mock-test.service.ts, notification.service.ts,
│  │  │             progress.service.ts, jobs.service.ts)
│  │  ├─ repositories/           # thin typed DB access per aggregate
│  │  └─ domain/                 # pure logic: fsrs.ts, topik-scoring.ts, plan-generator.ts, char-count.ts
│  │
│  ├─ schemas/                   # shared Zod schemas (API DTOs) usable client+server
│  ├─ types/database.ts          # generated: supabase gen types
│  └─ proxy.ts (Next 16 "proxy", was middleware.ts)
│
└─ tests/
   ├─ unit/        # vitest: domain + agents with mocked Claude
   ├─ fixtures/agents/            # recorded model outputs (valid + invalid)
   ├─ evals/       # optional: prompt quality evals run manually
   └─ e2e/         # playwright: login, today, review, writing, mock test
```

**Rules**: UI never imports from `src/server/agents` directly; it calls route handlers or server actions that call services. Prompts are only read via `prompt-loader.ts`. `src/server/domain` has zero I/O → 100 % unit-testable.
