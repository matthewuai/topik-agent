import { describe, expect, it } from "vitest";
import { profileFormSchema, safeNextPath } from "@/schemas/profile";

const base = {
  displayName: "Matthew",
  uiLocale: "vi",
  timezone: "Asia/Ho_Chi_Minh",
  dailyMinutes: "120",
  reminderTime: "19:00",
  currentLevel: "topik1_1",
  examFormat: "ibt",
  targetLevel: "topik2_4",
  examDate: "2027-09-12",
  targetScore: "320",
  gksIntake: "2028-embassy",
};

describe("profileFormSchema", () => {
  it("coerces form strings", () => {
    const v = profileFormSchema.parse(base);
    expect(v.dailyMinutes).toBe(120);
    expect(v.targetScore).toBe(320);
  });
  it("treats empty optional fields as missing", () => {
    const v = profileFormSchema.parse({ ...base, examDate: "", targetScore: "", gksIntake: "" });
    expect(v.examDate).toBeUndefined();
    expect(v.targetScore).toBeUndefined();
  });
  it("rejects bad time zones and times", () => {
    expect(profileFormSchema.safeParse({ ...base, timezone: "Mars/Base" }).success).toBe(false);
    expect(profileFormSchema.safeParse({ ...base, reminderTime: "25:00" }).success).toBe(false);
  });
  it("caps PBT target scores at 300", () => {
    expect(profileFormSchema.safeParse({ ...base, examFormat: "pbt", targetScore: "320" }).success).toBe(false);
    expect(profileFormSchema.safeParse({ ...base, examFormat: "pbt", targetScore: "170" }).success).toBe(true);
  });
});

describe("safeNextPath", () => {
  it("allows relative paths only", () => {
    expect(safeNextPath("/settings")).toBe("/settings");
    expect(safeNextPath("//evil.com")).toBe("/today");
    expect(safeNextPath("https://evil.com")).toBe("/today");
    expect(safeNextPath("/\\evil.com")).toBe("/today");
    expect(safeNextPath(undefined)).toBe("/today");
  });
});
