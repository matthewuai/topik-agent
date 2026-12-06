import { describe, expect, it } from "vitest";
import { newCard, nextIntervalDays, Rating, retrievability, review, State } from "@/server/domain/fsrs";

const t0 = new Date("2027-01-01T00:00:00Z");
const days = (n: number) => new Date(t0.getTime() + n * 86_400_000);

describe("FSRS basics", () => {
  it("R(S,S) = 0.9 and interval(S) ≈ S at 90 % retention", () => {
    expect(retrievability(10, 10)).toBeCloseTo(0.9, 5);
    expect(nextIntervalDays(10)).toBe(10);
    expect(nextIntervalDays(0.01)).toBe(1);
    expect(nextIntervalDays(1e9)).toBe(365 * 3);
  });
  it("higher retention means shorter intervals", () => {
    expect(nextIntervalDays(30, 0.95)).toBeLessThan(nextIntervalDays(30, 0.9));
  });
});

describe("review()", () => {
  it("new card: Again/Hard/Good stay in learning with minute steps, Easy graduates", () => {
    for (const [g, mins] of [[Rating.Again, 1], [Rating.Hard, 5], [Rating.Good, 10]] as const) {
      const r = review(newCard(t0), g, t0);
      expect(r.card.state).toBe(State.Learning);
      expect((r.card.dueAt.getTime() - t0.getTime()) / 60_000).toBe(mins);
    }
    const easy = review(newCard(t0), Rating.Easy, t0);
    expect(easy.card.state).toBe(State.Review);
    expect(easy.scheduledDays).toBeGreaterThanOrEqual(1);
  });

  it("initial difficulty decreases with better grades and stays in [1,10]", () => {
    const d = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy].map((g) => review(newCard(t0), g, t0).card.difficulty);
    expect(d[0]).toBeGreaterThan(d[3]!);
    d.forEach((x) => expect(x >= 1 && x <= 10).toBe(true));
  });

  it("learning → Good graduates to review in days", () => {
    const l = review(newCard(t0), Rating.Good, t0).card;
    const r = review(l, Rating.Good, new Date(t0.getTime() + 10 * 60_000));
    expect(r.card.state).toBe(State.Review);
    expect(r.scheduledDays).toBeGreaterThanOrEqual(1);
    expect(r.card.reps).toBe(2);
  });

  it("review intervals are ordered Hard ≤ Good < Easy and grow on success", () => {
    const card = review(newCard(t0), Rating.Easy, t0).card;
    const at = card.dueAt;
    const [h, g, e] = [Rating.Hard, Rating.Good, Rating.Easy].map((x) => review(card, x, at).scheduledDays);
    expect(h).toBeLessThanOrEqual(g!);
    expect(g).toBeLessThan(e!);
    const next = review(card, Rating.Good, at).card;
    expect(review(next, Rating.Good, next.dueAt).scheduledDays).toBeGreaterThan(g!);
  });

  it("lapse moves to relearning, counts the lapse and lowers stability", () => {
    const card = review(newCard(t0), Rating.Easy, t0).card;
    const r = review(card, Rating.Again, days(30));
    expect(r.card.state).toBe(State.Relearning);
    expect(r.card.lapses).toBe(1);
    expect(r.card.stability).toBeLessThanOrEqual(card.stability);
    expect(r.elapsedDays).toBeCloseTo(30, 5);
  });

  it("is pure: input card is not mutated", () => {
    const c = newCard(t0);
    const copy = { ...c };
    review(c, Rating.Good, t0);
    expect(c).toEqual(copy);
  });
});
