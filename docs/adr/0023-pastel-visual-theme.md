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

## Update 2026-12-17: theme rolled out to every learner page
- `PageHeader` takes `tone` (sun/blush/mint/sky) and `ko` (a large Korean watermark word): every learner page now opens with a pastel hero card (vocabulary/review mint, grammar/mock tests blush, reading/listening/AI/settings sky, writing/progress/notifications sun, GKS mint). Exam attempt and admin pages stay plain.
- TOPIK level colours (`components/study/level-style.ts`): level 1 mint, 2 sky, 3 sun, 4 blush. Used for vocabulary level filter pills and dots, grammar sections (grouped by level with a learned-progress bar) and reading cards.
- Bordered lists/cards replaced by white rounded cards on the cream ground; MCQ options and exam choices are filled pills (selected = sun, correct = mint, wrong = blush); flashcards are larger with a progress bar and pastel rating buttons.
