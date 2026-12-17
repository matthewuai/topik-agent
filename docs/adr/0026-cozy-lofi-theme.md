# ADR-0026: Cozy lo-fi theme (warm minimalism + soft claymorphism)

Status: accepted (2026-12-17). Supersedes the palette part of ADR-0023; layout rules there still apply.

## Context
The learner asked for a "cozy UI": warm minimalism with soft claymorphism (explicitly not hard
neubrutalism), a lo-fi / cottagecore dashboard that feels like a morning music app at home, so the data
feels less cold. Asked-for ingredients: warm beige/peach/green palette, 24–32px corners, bento grid, soft
shadows with faint borders, light paper grain, and continuous micro-interactions (spinning vinyl with a
moving tonearm, count-up numbers, hover lift, tab changes that morph without reloads).

## Decision
- **Tokens** (`globals.css`): beige paper `#F3EADF`, cream cards `#FFFAF3`, espresso ink `#3A2E28`, cocoa
  primary `#4A3B33`. Accent token names are kept so every page inherits the change: `sun` = butter `#F6DFA4`,
  `blush` = peach `#F6C7AA`, `mint` = sage `#CADFBA`, `sky` = dusty blue `#C5D9E2`; new `cocoa` accent.
  `rounded-3xl` = 28px, `rounded-2xl` = 20px. Warm dark set kept.
- **Clay surfaces**: `clay` utility (faint edge, inner top highlight, warm diffused drop shadow) on cards,
  tiles, page heroes, the sidebar and the bottom nav; `lift` utility (spring-ish translateY on hover) on
  clickable cards. Paper grain = fixed SVG-noise overlay on `body::before` (pointer-events none); two soft
  radial colour washes on the page background.
- **Motion**: the `motion` package (Framer Motion's successor, ~client only) is the one new dependency.
  Uses: shared-layout nav pill that glides between tabs (`layoutId`), page enter spring in
  `(app)/template.tsx` (opacity + y only; no filter/transform left behind that would trap fixed elements),
  staggered bento pop-in, `CountUp` for headline numbers. App Router navigation was already client-side.
- **Today = bento grid** (2 cols phone / 6 cols desktop): hero, record player (2 rows), streak, level, task
  list with a done counter, word of the day, 36-week journey.
- **Record player** (`VinylProgress`): the record spins while today's plan is unfinished; the tonearm moves
  from the outer to the inner groove as done minutes / planned minutes grows, lifts off when the day is
  finished; "now playing" shows the next task; play/pause toggles the spin and equaliser. It plays **no
  audio**: there is no licensed music source and the content rules forbid generated audio, so the needle
  follows study progress instead of music.
- `prefers-reduced-motion` turns animations off globally and in every motion component; counters start at 0
  on both server and client to avoid hydration mismatches.

## Consequences
All pages change colour/shape through tokens and `clay` with no per-page rewrites. Adds ~one client
dependency (`motion`). Optional later: let the learner attach their own lo-fi stream link to the player.
