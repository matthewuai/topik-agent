import { describe, expect, it } from "vitest";
import { addDays, daysBetween, isValidTimeZone, localHour, planWeek, studyDate } from "@/lib/dates";

describe("studyDate", () => {
  it("uses the learner's time zone, not UTC", () => {
    const instant = new Date("2026-12-04T17:30:00Z"); // 00:30 on 5 Dec in Hanoi
    expect(studyDate(instant, "Asia/Ho_Chi_Minh")).toBe("2026-12-05");
    expect(studyDate(instant, "UTC")).toBe("2026-12-04");
    expect(studyDate(instant, "Asia/Seoul")).toBe("2026-12-05");
  });
});

describe("localHour", () => {
  it("returns 0–23 in the given zone", () => {
    const instant = new Date("2026-12-04T12:00:00Z");
    expect(localHour(instant, "Asia/Ho_Chi_Minh")).toBe(19);
    expect(localHour(new Date("2026-12-04T17:00:00Z"), "Asia/Ho_Chi_Minh")).toBe(0);
  });
});

describe("date arithmetic", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("counts days between dates", () => {
    expect(daysBetween("2026-12-07", "2027-08-15")).toBe(251);
  });
  it("rejects malformed dates", () => {
    expect(() => addDays("07/12/2026", 1)).toThrow();
  });
});

describe("planWeek", () => {
  it("maps dates to 1-based weeks within a 36-week plan", () => {
    expect(planWeek("2026-12-07", "2026-12-07")).toBe(1);
    expect(planWeek("2026-12-07", "2026-12-13")).toBe(1);
    expect(planWeek("2026-12-07", "2026-12-14")).toBe(2);
    expect(planWeek("2026-12-07", addDays("2026-12-07", 36 * 7 - 1))).toBe(36);
    expect(planWeek("2026-12-07", addDays("2026-12-07", 36 * 7))).toBeNull();
    expect(planWeek("2026-12-07", "2026-12-06")).toBeNull();
  });
});

it("validates IANA time zones", () => {
  expect(isValidTimeZone("Asia/Ho_Chi_Minh")).toBe(true);
  expect(isValidTimeZone("Mars/Base")).toBe(false);
});
