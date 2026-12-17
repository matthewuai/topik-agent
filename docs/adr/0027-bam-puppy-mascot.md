# ADR-0027: "Bam" puppy study buddy

- Status: accepted (2026-12-17)

## Context
The user shared a reference image of a flat black dog character (a commercial brand's mascot) and asked to add a dog to the app.

## Decision
- Draw an **original** puppy, "Bam" (밤, chestnut), instead of copying the reference: cocoa fur in the cozy palette, floppy ears, butter bandana with the 한 tag. Pure SVG in `src/components/brand/pup.tsx`, no image assets.
- One articulated rig with five poses: `wag`, `sniff`, `jump` (standing rig) plus `sit` and `sleep`. CSS keyframes (`pup-*` in `globals.css`) animate tail wag, blink, hop, breathing and floating Zs; the global reduced-motion rule mutes them.
- `PupBuddy` (client) puts Bam on the Today hero: `wag` while tasks remain, `jump` when all are done, `sleep` when there is no plan for today. Tapping makes Bam hop and say a short Korean cheer.
- Bam also appears in empty states (sleeping), the loading skeleton (sniffing) and on the login page next to Tteok. Tteok stays the logo.
- Fur colours are tokens (`--pup-fur`, `--pup-shade`) with lighter values in dark mode.

## Consequences
No new dependencies or assets; the reference artwork is not used or bundled.
