/** Pastel chip colour per TOPIK level: 1 mint, 2 sky, 3 sun, 4 blush, 5–6 neutral. */
const LEVEL_CHIP: Record<string, string> = {
  topik1_1: "bg-mint",
  topik1_2: "bg-sky",
  topik2_3: "bg-sun",
  topik2_4: "bg-blush",
};

export function levelChipClass(level: string): string {
  return LEVEL_CHIP[level] ?? "bg-secondary";
}
