# ADR-21: Week 6 automation, notifications, analytics and GKS

Date: 2026-12-05 · Status: accepted

1. **Hourly dispatcher on pg_cron.** Vercel Hobby allows one daily cron, so Supabase `pg_cron` runs
   `public.dispatch_cron()` at minute 5 of every hour (migration 0011). It reads `app_url` and `cron_secret` from
   **Supabase Vault** and POSTs `/api/cron/dispatch` with `Authorization: Bearer <CRON_SECRET>` via `pg_net`; with no
   Vault secrets it is a no-op. Vercel's daily cron (`vercel.json`, 17:00 UTC) calls the same route as a backup
   (Vercel sends the same bearer header automatically when `CRON_SECRET` is set).
2. **Decisions are pure** (`domain/dispatcher.ts → planJobs`): for each onboarded learner, in their own time zone,
   the route ensures today's tasks and emits jobs: reminder at `reminder_time` if tasks are unfinished, review-due at
   12:00, streak-risk at 21:00 if 0 minutes, AI-inbox nudge at 09:00, daily snapshot at 23:00, weekly review on
   Sunday 20:00. Every job is idempotent (notification `dedupe_key`, run `idempotency_key`, snapshot upsert), so
   overlapping or repeated runs are harmless. The route uses the service-role client and filters every query by
   `user_id`; one learner's failure doesn't stop the others.
3. **Notifications** are rows in `notifications` (in-app page `/notifications`) and, when VAPID keys exist, Web Push
   via `web-push` to the learner's `push_subscriptions` (expired endpoints, 404/410, are deleted). `public/sw.js`
   only handles push + click (no offline cache). Without VAPID keys the in-app list still works.
4. **Weekly review** writes a `progress_snapshots` week row with measured numbers, then queues two manual AI runs in
   the AI inbox: `progress.weekly_report` (new agent; `validate()` requires the restated total minutes to match the
   input) and `planner.adjust_week`. Their validated output fills `summary_vi` and next week's targets.
5. **Progress dashboard** (`/progress`): stat tiles, 28-day minutes chart (single series, target line, hover tooltip,
   table view) and per-skill minutes/accuracy. No predicted score beyond the latest scaled mock total (no invented
   cut-offs, see ADR-20). The "radar" from the plan was replaced by a bar list: easier to read and compare.
6. **GKS** (`/gks`): timeline from `gks_facts` that are **published, verified and carry an https source URL** (DB
   constraints), plus a learner-owned `gks_checklist` (new table, RLS own rows). Facts are entered in `/admin/gks`.
   No dates are hard-coded or AI-generated.
7. **Export**: `GET /api/export` returns the caller's own rows (RLS client) from every learner table as JSON.
