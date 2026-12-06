# ADR-0024: Run functions in Singapore and verify auth locally

Status: accepted (2026-12-06)

## Context
Page navigation felt slow. Response headers showed `x-vercel-id: hkg1::iad1::…`: the learner
(Vietnam) hits the Hong Kong edge, but server functions ran in Vercel's default region,
Washington D.C. (`iad1`), while Supabase lives in Singapore. Every Supabase call crossed the
Pacific twice. A single page load also called `auth.getUser()` (an Auth server round trip) in
the proxy and again in the page, before any data query.

## Decision
- `vercel.json` pins functions to `sin1` (Singapore), next to Supabase and the learner.
  Hobby allows one region, which is all we need.
- The proxy, `requireUser()`, `routeUser()`, `/` and `/login` use `auth.getClaims()` through
  `lib/supabase/claims.ts`. It verifies the JWT signature locally with the project's cached
  JWKS (asymmetric signing keys), so no Auth round trip per request; with legacy HS256 keys it
  falls back to `getUser()`. Only `user.id` was ever used, so nothing else changes.

## Consequences
- Each request saves two Auth round trips; each remaining query is ~US↔SG faster.
- A revoked session stays valid until its access token expires (default 1 h). RLS in Postgres
  still verifies the same JWT, so data access is unchanged. Acceptable for a personal app.
- Vercel Cron also runs from `sin1`; schedules are UTC and unaffected.
