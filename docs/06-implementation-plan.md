# 06 — 6-Week Implementation Plan

## Status
| Week | Status | Notes |
|---|---|---|
| 1 | **Done (2026-12-04)** | Scaffold, migrations 0001–0009, RLS (19 pgTAP tests), seeds (36-week syllabus, 338 vocab, 30 grammar, sample reading), CI. Supabase cloud project live (2026-12-05, migrations via `Deploy database` workflow); Vercel project `topik-agent` (Hobby) deploys `main`. |
| 2 | **Done (2026-12-05)** | Magic-link auth (+ Google behind a flag), route protection, onboarding, app shell (sidebar + mobile bottom nav), Today page, Settings, PWA manifest, Playwright e2e in CI. ADR-17. |
| 3 | **Done (2026-12-05)** | FSRS-5 (in-house), rule-based plan + lazy daily tasks, vocabulary browse/learn/review (flip + typing), grammar lessons + practice, reading player with server grading, study timer/sessions. ADR-18. |
| 4 | **Done (2026-12-05)** | Agent core (Zod → validate → one repair → persist), manual Claude Pro provider, AI inbox, writing editor (원고지) + grading, grammar explain, vocabulary enrich, reading generate, planner adjust. ADR-19. |
| 5 | **Done (2026-12-05)** | Admin audio ingest (server SHA-256, rights verification), signed-URL player, listening pages, admin item editor (choice/insertion/ordering/drag-drop/writing), mock-test builder, timed attempt engine with server deadlines, scoring + scaling, results, Exam Agent. 8 new pgTAP checks. ADR-20. |
| 6 | **Done (2026-12-05)** | pg_cron hourly dispatcher (Vault secrets) + daily Vercel cron backup, in-app notifications + Web Push, daily/weekly snapshots, Progress Agent (manual), progress dashboard, GKS timeline + checklist + admin facts, JSON export, e2e for cron/progress/GKS/export. ADR-21, ADR-22 (Next 16 upgrade + production-only fixes). Production setup: docs/09. |
| Content | **Expanded again (2026-12-17)** | +1,232 vocab (level 3: 471, level 4: 761 → total 3,182) in `vocabulary_topik2_more.tsv`, +12 original TOPIK II reading passages / 21 MCQs (main idea, blank, title, ordering, sentence insertion, survey) in `reading_topik2_more.json`. Reading files other than the original two now get their own `11_reading_<name>.sql` so production applies them. |
| Post-v1 | **Motivation layer (2026-12-17)** | Streaks, XP + levels, 14 badges, 26-week study heatmap, 36-week journey with exam countdown, word of the day on Today/Progress. Derived from existing tables, no migration. ADR-25. |
| Content | **Expanded (2026-12-07)** | Curated seed content: 1,950 vocab (TOPIK I 931, level 3 561, level 4 458), 151 grammar points (incl. written style for Q51–54) with 154 practice MCQs (one practice lesson per point), 27 original reading passages / 43 MCQs (TOPIK I + II question types). Sources in `supabase/seed/data/`, built by `pnpm db:seeds` (one seed SQL per data file; production runs a seed file only once, so new content goes in new data files); all hand-written, none are official TOPIK items. |

Assumes ~15–20 dev hours/week with Claude Code. The 8 phases of the spec map onto 6 weeks; each week ends with a **milestone, a demo, and a docs update**. Nothing in week N+1 starts until week N's exit criteria pass.

| Week | Phases | Deliverables | Exit criteria |
|---|---|---|---|
| **1** | P1 (done) + **P2** Project structure & DB | Next.js + TS strict + Tailwind + shadcn scaffold; Supabase project; migrations 0001–0008 (all tables, enums, RLS); storage buckets; generated DB types; `env.ts`; seed skeleton (36-week phases, 300 sample vocab, 30 grammar); CI (lint, typecheck, vitest) on GitHub Actions; Vercel preview deploys | `supabase db reset` runs clean; pgTAP RLS tests prove user A can't read user B; CI green |
| **2** | **P3** Frontend & auth | Auth (magic link + Google), middleware, onboarding (goal, exam date, TZ, reminder time, diagnostic stub); app shell + nav; Today page reading `daily_tasks`; shared EmptyState/ErrorState/Skeleton; settings page; PWA manifest | Can sign up → onboard → see an (empty-state) Today page on Vercel preview; Playwright login test |
| **3** | **P4** Learning modules (no AI yet) | Rule-based plan & daily-task generator (`domain/plan-generator.ts`); vocabulary browse + **FSRS review** (flashcards, typing mode); grammar lesson page; reading exercise player (MCQ) with deterministic grading; study session timer & logging | Unit tests for FSRS, plan generator, scoring; you can do a full day's vocab+grammar+reading on seed content |
| **4** | **P5** Claude API & agents | Agent core (run-agent, structured output, Zod, repair, cost tracking, budget guard) **with the `manual` provider (copy prompt → Claude Pro → paste JSON) as the default and an `api` provider kept behind a flag**; "AI inbox" page listing pending AI tasks; Planner (create + adjust), Vocabulary enrich, Grammar explain, Reading generate/explain, **Writing grade Q51–54** with 원고지-style editor and feedback view; Orchestrator event router; job queue + polling | Each agent has fixture tests incl. invalid-output rejection; writing feedback end-to-end < 60 s; cost visible in admin |
| **5** | **P6** Listening library & mock tests | Admin audio ingest (upload, checksum, rights status, transcript, verified key); signed-URL player; listening exercises + Listening explain agent; mock test builder for **IBT (primary) and PBT** incl. word/sentence insertion & drag-drop items, timed attempt engine (server deadlines), scoring, results page; Exam Agent analysis | Unverified/unlicensed audio cannot be published (DB constraint test); a full TOPIK II mock can be taken and scored |
| **6** | **P7** Automation + **P8** Analytics, testing, deploy | Supabase `pg_cron` hourly dispatcher + one daily Vercel Hobby cron as backup → (daily plan, reminders, review-due, weekly report, job processor); in-app notifications + Web Push; Progress Agent + snapshots; progress dashboard (minutes, accuracy, radar, predicted score); GKS page (timeline + checklist v1); Playwright e2e for critical paths; production deploy, backups/export, README/docs final | Production URL live; reminders arrive at configured local time; e2e suite green; docs updated |

### Learning can start early
From the end of **week 3** the app supports daily vocab/grammar/reading study; listening uses your existing materials outside the app until week 5.

### Post-v1 backlog
GKS SOP/study-plan feedback & interview practice · grammar sentence checker chat · email fallback notifications · offline review · richer analytics (forgetting curve, question-type heatmap) · prompt eval dashboard.

### Risks
| Risk | Mitigation |
|---|---|
| Authorized listening content limited | Inventory sources in week 1 (see 07); app works with whatever is verified |
| AI grading inaccuracy for writing | Show confidence + "AI estimate"; calibrate with eval set; periodically compare with a human teacher |
| Vercel Hobby cron limits | pg_cron hourly dispatcher (free) + daily Vercel cron backup |
| No API budget | Manual-only (Claude Pro copy-paste); background jobs are rule-based |
| Copy-paste friction | Batch AI tasks weekly (one chat per week for vocab/grammar enrichment + progress review); prompts include the JSON schema and a one-click repair prompt |
| No audio yet | Week 1 task: user downloads official TOPIK past papers / IBT samples from topik.go.kr; app usable without listening until then |
| Scope creep vs study time | Strict weekly exit criteria; the app must not eat the 120 min/day of study |
