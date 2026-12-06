# ADR-17: Week 2 auth, onboarding and app shell

Date: 2026-12-05 · Status: accepted

1. **Magic link (PKCE) is the primary sign-in.** `signInWithOtp` runs in a server action; the link lands on
   `/auth/callback`, which exchanges the code (or verifies a `token_hash`) for a session cookie. The link must be
   opened in the browser that requested it. Supabase's built-in SMTP (a few emails/hour) is enough for one learner.
2. **Google sign-in is behind `NEXT_PUBLIC_AUTH_GOOGLE=true`.** It needs a Google Cloud OAuth client configured in
   Supabase; until then the button is hidden instead of failing.
3. **Two layers of route protection.** Middleware redirects signed-out requests to `/login?next=…` (API routes get
   401); every page/action still calls `requireUser()` / `requireOnboardedUser()` (`src/server/auth.ts`).
   `next` is restricted to same-site relative paths (`safeNextPath`) to prevent open redirects.
4. **Onboarding lives outside the `(app)` group** (`(setup)/onboarding`) so the app layout can redirect
   non-onboarded users without a loop. Onboarding and Settings share one form, one Zod schema
   (`schemas/profile.ts`) and one service (`profile.service.ts`); the first save sets `profiles.onboarded_at`.
5. **UI language** is stored in `profiles.ui_locale` and mirrored into the `NEXT_LOCALE` cookie on save.
6. **E2E** runs against the local Supabase stack and reads magic-link emails from its Mailpit (CI job `e2e`).
