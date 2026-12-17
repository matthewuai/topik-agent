# ADR-0025: Motivation layer (streaks, XP, badges, heatmap, journey)

- Status: accepted (2026-12-17)

## Context
The learner found the app functional but flat: nothing showed daily progress or rewarded consistency, which matters for a 36-week, 120 min/day plan.

## Decision
Add a derived motivation layer, `src/server/domain/motivation.ts` (pure, unit-tested) + `services/motivation.service.ts`:
- **Active day** = ≥1 study minute, a card review, an answered exercise or a completed task (study day in the learner's TZ).
- **Streak**: current (today, or through yesterday while today is still open) and best.
- **XP**: 1/minute, 2/review, 1/answer (+4 if correct), 10/task, +20 when the daily minute goal is met. Level n needs 50·n·(n−1) XP; Korean rank titles 새싹 → 달인.
- **Badges** (14) from all-time totals; **heatmap** of the last 26 weeks relative to the daily goal; **journey** = plan week /36 with the syllabus theme and exam countdown; **word of the day** = deterministic hash of the date over published words up to the learner's level.

Nothing is stored: everything is recomputed from `study_sessions`, `vocabulary_reviews`, `exercise_attempts`, `daily_tasks`, `test_attempts` and `vocabulary_cards` since the profile was created. No migration, no new RLS surface. Reads page through PostgREST's 1,000-row cap; `countKnownCards` now uses head counts for the same reason (it silently capped at 1,000 cards before).

## Consequences
- Rule changes (XP weights, badges) apply retroactively, which is fine for one learner.
- Cost grows with history (~1 year ≈ a few thousand rows per page load). If it becomes slow, cache daily totals in `progress_snapshots`.
