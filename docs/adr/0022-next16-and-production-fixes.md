# ADR-22: Next.js 16 upgrade and production-only fixes

Date: 2026-12-05 · Status: accepted

Running the e2e suite against a production build (as CI does) exposed two bugs that dev mode hid:

1. **Stale reads inside one render.** Next memoizes identical GET `fetch` calls during a server render, so
   `list tasks → insert → list tasks` returned the first (empty) list: Today was blank right after onboarding.
   Both Supabase server clients now use `lib/supabase/fetch.ts` (`no-store` + a fresh `AbortSignal` per request,
   which opts out of memoization). Database reads must never be memoized.
2. **Server-action forms intermittently stuck "pending"** (about 1 in 8 submits, since week 2) on Next 15.5.29 /
   React 19.1: the server saved and answered normally, but the client transition never finished. Not fixed by
   React 19.1.10, disabling streaming metadata, or turning off prefetch. **Upgraded to Next 16.5 + React 19.3**:
   0 failures in 32 stress submits and 3 consecutive green full e2e runs.

Upgrade consequences: `middleware.ts` → `proxy.ts` (`export function proxy`), ESLint flat config from
`eslint-config-next` directly (`next lint` is gone), and three React Compiler lint fixes (no `Date.now()` during
render, no synchronous `setState` in effects). The push service worker is registered only when the learner turns
push on, with scope `/push/` so it never controls app pages. The e2e `page.goto` waits for network idle so tests
never click before hydration. Local `supabase/config.jsonc` allows more sign-ins per 5 min for e2e runs.
