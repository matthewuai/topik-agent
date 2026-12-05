import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { clampActiveSeconds } = await import("@/server/services/session.service");

describe("clampActiveSeconds", () => {
  const start = new Date("2027-01-01T10:00:00Z");
  const now = new Date("2027-01-01T10:30:00Z");
  it("caps at wall-clock time", () => expect(clampActiveSeconds(start, now, 99_999)).toBe(1800));
  it("never negative", () => expect(clampActiveSeconds(start, now, -5)).toBe(0));
  it("keeps honest values", () => expect(clampActiveSeconds(start, now, 1200.7)).toBe(1200));
});
