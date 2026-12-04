// "Study day" helpers. A study day is a calendar date in the learner's time zone,
// never in UTC (a 23:30 session in Hanoi belongs to that Hanoi date).

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Calendar date (YYYY-MM-DD) of `instant` in `timeZone`. */
export function studyDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Hour (0–23) of `instant` in `timeZone`. Used by the hourly dispatcher. */
export function localHour(instant: Date, timeZone: string): number {
  const h = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(instant);
  return Number.parseInt(h, 10);
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  if (!DATE_RE.test(date)) throw new Error(`invalid date: ${date}`);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export function daysBetween(from: string, to: string): number {
  if (!DATE_RE.test(from) || !DATE_RE.test(to)) throw new Error("invalid date");
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** 1-based plan week for `date` given the plan start date, or null if outside the plan. */
export function planWeek(startDate: string, date: string, totalWeeks = 36): number | null {
  const d = daysBetween(startDate, date);
  if (d < 0) return null;
  const week = Math.floor(d / 7) + 1;
  return week > totalWeeks ? null : week;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}
