# ADR-0023: Pastel visual theme and mascot

Status: accepted (2026-12-06)

## Context
The first UI used the stock shadcn neutral palette. The learner asked for a friendlier look and supplied a
reference style: cream background, rounded white cards, a pastel palette, rounded type, black pill buttons
with a yellow arrow dot, coloured chips and a blob mascot.

## Decision
- Theme tokens only (`src/app/globals.css`): cream `#F7F3EF` ground, ink `#111111` primary, white cards,
  `--radius: 1.25rem`, plus four accent tokens usable as Tailwind colours: `sun #FFE59A`, `blush #FFB5C1`,
  `mint #B7E1D1`, `sky #A9D3FF`. A matching dark set is kept for future use.
- Font: Nunito via `next/font` (latin + vietnamese subsets); Hangul falls back to the system Korean font.
- Our own mascot ("Tteok", a mint rice-cake blob with a 한 tag) as inline SVG in `components/brand`. The
  reference studio's logo, mascot and brand are not reused.
- shadcn primitives changed only in theming classes (radius, weight, outline style).
- Skill → chip colour mapping lives in `components/study/skill-style.ts`.

## Consequences
Every page picks up the theme through tokens; only Today, home, login, progress tiles, the shell and the
common empty/error states got layout changes. Other pages can adopt pastel tiles incrementally.
