# 08 — Automation, Security, Testing & Deployment

## Automation
`vercel.json`
```json
{ "crons": [
  { "path": "/api/cron/dispatch", "schedule": "0 * * * *" },
  { "path": "/api/cron/weekly-review", "schedule": "0 13 * * 0" }
] }
```
**Decision (ADR-14): Vercel Hobby.** Hobby only allows daily crons, so `vercel.json` keeps one daily job (`0 17 * * *` UTC = 00:00 Vietnam) as a backup, and the hourly dispatch is done by Supabase `pg_cron` + `pg_net` calling `/api/cron/dispatch` with the `CRON_SECRET`. Remove the hourly entry above from `vercel.json` on Hobby.

Dispatcher, per user, computes local time and runs idempotent jobs:
| Job | When (local) | Idempotency key |
|---|---|---|
| ensure daily tasks | 00:00–01:00 | `daily_plan:{user}:{date}` |
| daily reminder | `reminder_time` hour, if tasks not done | `daily_reminder:{date}` |
| review due | 12:00 if due cards > 0 | `review_due:{date}` |
| streak at risk | 21:00 if 0 minutes today | `streak_risk:{date}` |
| process agent jobs | every run | row lock `for update skip locked` |
| weekly review | Sunday evening | `weekly:{user}:{week}` |

Notifications are inserted into `notifications` (unique `dedupe_key`), then pushed via `web-push` to `push_subscriptions`; 410 responses delete the subscription.

## Security checklist
- [ ] `import 'server-only'` in all `src/server/**` and `lib/supabase/admin.ts`
- [ ] env validated with Zod at boot; `.env.example` has names only
- [ ] RLS enabled on every table (CI check: query `pg_tables` where `rowsecurity = false` → fail)
- [ ] Answer keys never sent to client before submission
- [ ] Cron routes require `CRON_SECRET`
- [ ] Per-user agent rate limit + monthly budget guard
- [ ] Signed audio URLs ≤ 5 min TTL
- [ ] Zod validation on every route handler body/params
- [ ] Security headers (CSP, frame-ancestors none)

## Testing strategy
| Layer | Tool | Must cover |
|---|---|---|
| Domain (pure) | Vitest | FSRS scheduling, plan generator, TOPIK scoring & level mapping, Korean char counting (원고지 rules), TZ day boundaries |
| Agents | Vitest + mocked Claude | schema rejection, `validate()` rules, repair retry, budget guard |
| Services | Vitest + local Supabase | daily task generation idempotency, attempt deadline enforcement |
| DB | pgTAP | RLS isolation, publish constraints |
| E2E | Playwright | login → onboarding → today → review → writing feedback → mock test |

## Deployment
GitHub → Vercel (preview per PR, production on `main`). Supabase: separate `dev` (local CLI) and `prod` projects; migrations applied via `supabase db push` in a GitHub Action on merge. Secrets in Vercel/GitHub env, never in repo.

## Documentation upkeep
After each milestone update: `docs/06` status table, any changed schema in `docs/03`, new ADRs in `docs/adr/`, and CLAUDE.md if conventions changed.
