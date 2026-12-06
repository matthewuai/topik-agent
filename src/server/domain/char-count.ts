// 원고지-style character counting (pure). Every character and every space fills one cell;
// line breaks do not. Counts grapheme clusters so composed Hangul is one character.

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;

export function countChars(text: string): number {
  const s = text.normalize("NFC").replace(/\r?\n/g, "");
  if (!segmenter) return [...s].length;
  return Array.from(segmenter.segment(s)).length;
}

export type WritingType = "writing_51_52" | "writing_53" | "writing_54" | "writing_ibt_short" | "writing_ibt_essay";

/** Target length per item type (null = sentence completion, no range). */
export const LENGTH_RANGE: Record<WritingType, { min: number; max: number } | null> = {
  writing_51_52: null,
  writing_53: { min: 200, max: 300 },
  writing_54: { min: 600, max: 700 },
  writing_ibt_short: { min: 200, max: 300 },
  writing_ibt_essay: { min: 600, max: 700 },
};

/**
 * Max score per item. PBT values are the published TOPIK II scale (51/52: 10 each, 53: 30,
 * 54: 50). IBT short/essay use the same values provisionally (ADR-19) until confirmed.
 */
export const MAX_SCORE: Record<WritingType, number> = {
  writing_51_52: 10,
  writing_53: 30,
  writing_54: 50,
  writing_ibt_short: 30,
  writing_ibt_essay: 50,
};

export function lengthStatus(type: WritingType, chars: number): "ok" | "short" | "long" | "n/a" {
  const r = LENGTH_RANGE[type];
  if (!r) return "n/a";
  return chars < r.min ? "short" : chars > r.max ? "long" : "ok";
}
