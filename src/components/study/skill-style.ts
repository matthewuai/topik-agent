/** Pastel chip colour per study skill (Tailwind classes from the theme tokens). */
export const skillChip: Record<string, string> = {
  vocabulary: "bg-mint",
  review: "bg-mint",
  grammar: "bg-blush",
  reading: "bg-sky",
  listening: "bg-sky",
  writing: "bg-sun",
};

export function skillChipClass(skill: string): string {
  return skillChip[skill] ?? "bg-secondary";
}
