import { describe, expect, it } from "vitest";
import { deadlineFor, estimateLevel, isOpen, scaledTotal, sectionScores } from "@/server/domain/topik-scoring";

describe("sectionScores", () => {
  it("sums per section and tracks pending writing", () => {
    const s = sectionScores([
      { section: "reading", points: 2, earned: 2 },
      { section: "reading", points: 2, earned: 0 },
      { section: "listening", points: 3, earned: 5 },
      { section: "writing", points: 30, earned: null },
    ]);
    expect(s.reading).toEqual({ earned: 2, max: 4, pending: 0 });
    expect(s.listening.earned).toBe(3); // capped at item points
    expect(s.writing).toEqual({ earned: 0, max: 30, pending: 30 });
  });
});

describe("scaling and level", () => {
  it("scales to the official total", () => {
    expect(scaledTotal(50, 100, "pbt")).toBe(150);
    expect(scaledTotal(50, 100, "ibt")).toBe(300);
    expect(scaledTotal(1, 0, "ibt")).toBe(0);
  });
  it("PBT cut-offs", () => {
    expect(estimateLevel(119, "pbt")).toBeNull();
    expect(estimateLevel(120, "pbt")).toBe("topik2_3");
    expect(estimateLevel(150, "pbt")).toBe("topik2_4");
    expect(estimateLevel(190, "pbt")).toBe("topik2_5");
    expect(estimateLevel(230, "pbt")).toBe("topik2_6");
  });
  it("IBT only maps the confirmed level-4 band", () => {
    expect(estimateLevel(300, "ibt")).toBe("topik2_4");
    expect(estimateLevel(290, "ibt")).toBeNull();
    expect(estimateLevel(400, "ibt")).toBeNull();
  });
});

describe("deadlines", () => {
  const start = new Date("2027-01-01T00:00:00Z");
  it("sums section minutes", () => {
    expect(deadlineFor(start, [{ minutes: 60 }, { minutes: 70 }]).toISOString()).toBe("2027-01-01T02:10:00.000Z");
  });
  it("closes after the deadline or once submitted", () => {
    const d = new Date("2027-01-01T01:00:00Z");
    expect(isOpen("in_progress", d, new Date("2027-01-01T00:59:59Z"))).toBe(true);
    expect(isOpen("in_progress", d, new Date("2027-01-01T01:00:01Z"))).toBe(false);
    expect(isOpen("submitted", d, start)).toBe(false);
  });
});
