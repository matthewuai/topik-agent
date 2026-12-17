# ADR-0027: "Bam" puppy study buddy

- Status: accepted (2026-12-17)

## Context
The user shared a reference image of a flat black dog character (a commercial brand's mascot) and asked to add a dog to the app.

## Decision
- Draw an **original** puppy, "Bam" (밤, chestnut), in the same flat-silhouette genre as the reference (solid warm-black shape, big white eyes, stick legs, flick tail) but not a copy of it: Bam has one perky and one folded ear and a butter 한 name tag. Pure SVG in `src/components/brand/pup.tsx`, no image assets.
- One articulated rig with poses `wag`, `sniff`, `jump`, `run`, plus `sleep`. CSS keyframes (`pup-*` in `globals.css`) animate tail wag, trot, gallop legs, sniffing head, hop, blink, breathing and floating Zs; the global reduced-motion rule mutes them.
- `PupBuddy` (client) puts Bam on the Today hero: `wag` while tasks remain, `jump` when all are done, `sleep` when there is no plan for today. Tapping makes Bam hop and say a short Korean cheer.
- Bam also appears in empty states (sleeping), the loading skeleton (running) on the landing and login pages, and runs along the 36-week journey bar.
- Bam replaces Tteok (and the old 한 app icon) as the site mascot: `Logo` uses `PupFace` (Bam's head on a butter disc); PWA icons (`public/icons/*`) and `favicon.ico` are regenerated from the same face. The `Mascot`/Tteok component is removed. Supersedes the mascot part of ADR-0023.
- Fur colour is a token (`--pup-fur`).
- Same change brightens the cozy palette (user found it too dull): creamier background, more saturated accents (sun #FFD66B, blush #FFB38A, mint #A9DC8F, sky #9FD3F0), stronger background glows. Token names unchanged.

## Consequences
No new dependencies or assets; the reference artwork is not used or bundled.
