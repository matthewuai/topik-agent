import { describe, expect, it } from "vitest";
import { countChars, lengthStatus } from "@/server/domain/char-count";

describe("countChars", () => {
  it("counts Hangul syllables and spaces, not newlines", () => {
    expect(countChars("저는 학생입니다.")).toBe(9);
    expect(countChars("가\n나")).toBe(2);
    expect(countChars("가\r\n나 ")).toBe(3);
  });
  it("treats decomposed Hangul as one character each", () => {
    expect(countChars("한국".normalize("NFD"))).toBe(2);
  });
});

describe("lengthStatus", () => {
  it("checks Q53/Q54 ranges", () => {
    expect(lengthStatus("writing_53", 199)).toBe("short");
    expect(lengthStatus("writing_53", 250)).toBe("ok");
    expect(lengthStatus("writing_54", 701)).toBe("long");
    expect(lengthStatus("writing_51_52", 5)).toBe("n/a");
  });
});
