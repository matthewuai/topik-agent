# TOPIK Agent

Personal web app: Korean from Beginner 1 to **TOPIK II level 4** (IBT 300–340/600) in 36 weeks,
toward a GKS Master's application (Embassy track, 2028 intake).

Stack: Next.js (App Router) · TypeScript strict · Tailwind · shadcn/ui · Supabase · Zod · next-intl (vi/en) · Vitest.
AI runs in **manual mode**: the app prepares prompts that you run in claude.ai on Claude Pro and paste the JSON back (no API key, US$0).

Read [CLAUDE.md](CLAUDE.md) for development rules and [docs/](docs/) for the design
(start with [06-implementation-plan.md](docs/06-implementation-plan.md) for status).

## Run locally

Requires Node 20+, pnpm, and Docker (for local Supabase).

```bash
pnpm install
pnpm db:start                 # starts local Supabase, applies migrations + seed
cp .env.example .env.local    # fill NEXT_PUBLIC_SUPABASE_URL / ANON_KEY from `pnpm exec supabase status`
pnpm dev                      # http://localhost:3000
```

Checks: `pnpm lint && pnpm typecheck && pnpm test`, database: `pnpm db:reset && pnpm db:test`.

## Layout

```
supabase/migrations   schema, RLS, storage (one file per change, never edit an applied one)
supabase/seed         syllabus, vocabulary, grammar, sample content (data/ is the source)
supabase/tests        pgTAP RLS tests
src/app               routes · src/components UI · src/lib clients/env/dates · src/server domain + agents
messages/             vi.json, en.json
docs/                 design docs and ADRs
```

## Cloud database (Supabase)

`.github/workflows/db-deploy.yml` applies migrations + seeds to the cloud project on every merge to `main`
that touches `supabase/`, or manually from the Actions tab ("Deploy database" → Run workflow).
It needs three repository secrets (Settings → Secrets and variables → Actions):
`SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`.

## Production

Live at https://topik-agent.vercel.app (Vercel Hobby, deploys `main`). One-time secrets and the hourly
dispatcher setup are in [docs/09-production-setup.md](docs/09-production-setup.md).
End-to-end tests: `pnpm test:e2e` (needs local Supabase and `.env.local`).
