// Mock-test scoring in code (pure). Objective items reuse scoring.ts; this file aggregates
// sections, scales to the official total and maps to a level estimate.

export type Section = "listening" | "reading" | "writing";
export type Format = "ibt" | "pbt";
export type Level = "topik2_3" | "topik2_4" | "topik2_5" | "topik2_6";

export type ItemScore = { section: Section; points: number; earned: number | null };

export type SectionScores = Record<Section, { earned: number; max: number; pending: number }>;

export function sectionScores(items: ItemScore[]): SectionScores {
  const out: SectionScores = {
    listening: { earned: 0, max: 0, pending: 0 },
    reading: { earned: 0, max: 0, pending: 0 },
    writing: { earned: 0, max: 0, pending: 0 },
  };
  for (const i of items) {
    const s = out[i.section];
    s.max += i.points;
    if (i.earned === null) s.pending += i.points;
    else s.earned += Math.min(i.earned, i.points);
  }
  return out;
}

/** Official TOPIK II totals: PBT 300 (3 × 100), IBT 600. */
export const OFFICIAL_TOTAL: Record<Format, number> = { pbt: 300, ibt: 600 };

/** Scales a raw result to the official total (mock tests may have fewer items than the real exam). */
export function scaledTotal(earned: number, max: number, format: Format): number {
  if (max <= 0) return 0;
  return Math.round((earned / max) * OFFICIAL_TOTAL[format]);
}

/**
 * Level estimate from the scaled total. PBT uses the published TOPIK II cut-offs
 * (3: 120, 4: 150, 5: 190, 6: 230). For IBT only the level-4 band (291–360/600) is confirmed,
 * so other IBT totals return null instead of a guess.
 */
export function estimateLevel(scaled: number, format: Format): Level | null {
  if (format === "pbt") {
    if (scaled >= 230) return "topik2_6";
    if (scaled >= 190) return "topik2_5";
    if (scaled >= 150) return "topik2_4";
    if (scaled >= 120) return "topik2_3";
    return null;
  }
  return scaled >= 291 && scaled <= 360 ? "topik2_4" : null;
}

/** Server-side deadline: answers are accepted only while now ≤ deadline (no client clock). */
export function isOpen(status: string, deadline: Date, now: Date): boolean {
  return status === "in_progress" && now.getTime() <= deadline.getTime();
}

export function deadlineFor(start: Date, sections: { minutes: number }[]): Date {
  const minutes = sections.reduce((a, s) => a + Math.max(0, s.minutes), 0);
  return new Date(start.getTime() + Math.max(1, minutes) * 60_000);
}
