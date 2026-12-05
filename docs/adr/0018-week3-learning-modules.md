# ADR-18: Week 3 learning modules (no AI)

Date: 2026-12-05 · Status: accepted

1. **FSRS-5 implemented in `server/domain/fsrs.ts`** (default weights, 90 % retention, 3-year cap) instead of
   the `ts-fsrs` package: v6 requires Node ≥ 24 and a different card model. Learning steps 1/5/10 min, relearning
   10 min; Hard ≤ Good < Easy enforced for review cards. Unit-tested.
2. **Plan generation is lazy and rule-based.** Onboarding creates the active plan (36 `study_weeks` copied from
   `syllabus_weeks`, starting on the onboarding day in the learner's TZ). Each day's `daily_tasks` are generated
   on the first visit to Today (`ensureDailyTasks`, idempotent via the unique key); the week-6 cron will
   pre-generate them. Day 7 of every plan week is a light review + recap day. Listening tasks point to the
   learner's own materials until authorized audio is published.
3. **Objective grading** (`server/domain/scoring.ts`) runs on the server. The route checks visibility with the
   learner's RLS client, then reads `answer_key`/`explanation` and writes `exercise_attempts` with the service-role
   client (`adminEnv()` needs only `SUPABASE_SERVICE_ROLE_KEY`). The key reaches the browser only after answering.
4. **Study sessions** start when a study screen opens and count only visible-tab seconds; the server clamps active
   seconds to wall-clock time. "Complete task" marks the linked daily task done.
5. **New words** are picked by level then frequency rank, skipping words already in the deck.
