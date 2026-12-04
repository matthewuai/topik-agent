# ADR-16: Week 1 schema adjustments vs. the Phase 1 design

Date: 2026-12-04 · Status: accepted

Changes made while turning `docs/03-database-schema.md` into migrations:

1. **`syllabus_weeks` catalog table** (new). The 36-week phase skeleton is shared content; a user's
   `study_weeks` are copied from it when a plan is created, then adjusted by the Planner.
2. **`gks_facts` table** (new). Enforces the rule that GKS dates/requirements come only from
   admin-curated entries: `source_url` is required (https) and publishing requires `verified_at`.
3. **`agent_runs` created before content tables** so `agent_run_id` columns are real foreign keys.
   Default `provider` is `manual` (Claude Pro copy-paste), matching the user's choice.
4. **Answer keys hidden by column grants**, not a view: learners can `select` every `exercises`
   column except `answer_key` and `explanation`; the server reads those with the service role after grading.
5. **Role changes blocked by trigger** (`prevent_role_change`) instead of a self-referencing RLS check,
   which avoids policy recursion.
6. **Server-written tables are read-only for learners** (`exercise_attempts`, `test_attempts`,
   `test_answers`, `writing_feedback`, `progress_snapshots`, `agent_runs`) so scores, deadlines and AI
   output cannot be forged from the browser. `vocabulary_reviews` is append-only.
7. **Extra integrity checks**: listening exercises can be published only if their audio is published
   (trigger); `audio_assets.transcript_source` can never be `ai_generated`; `checksum_sha256` must be a
   SHA-256 hex string; one active plan per user; `grammar_points.slug` for stable URLs.
8. **Vercel Hobby cron**: `vercel.json` keeps one daily backup job (`0 17 * * *` UTC = 00:00 Vietnam);
   the hourly dispatcher will be Supabase `pg_cron` (week 6).
