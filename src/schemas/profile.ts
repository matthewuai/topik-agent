import { z } from "zod";
import { isValidTimeZone } from "@/lib/dates";

export const topikLevels = ["topik1_1", "topik1_2", "topik2_3", "topik2_4", "topik2_5", "topik2_6"] as const;
export const examFormats = ["ibt", "pbt"] as const;
export const uiLocales = ["vi", "en"] as const;

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

/** Onboarding + settings form. FormData values arrive as strings, hence the coercions. */
export const profileFormSchema = z
  .object({
    displayName: z.string().trim().min(1).max(60),
    uiLocale: z.enum(uiLocales),
    timezone: z.string().refine(isValidTimeZone, "invalid time zone"),
    dailyMinutes: z.coerce.number().int().min(15).max(300),
    reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    currentLevel: z.enum(topikLevels),
    examFormat: z.enum(examFormats),
    targetLevel: z.enum(topikLevels),
    examDate: z.preprocess(emptyToUndefined, z.iso.date().optional()),
    targetScore: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(600).optional()),
    gksIntake: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  })
  .refine((v) => v.examFormat !== "pbt" || v.targetScore === undefined || v.targetScore <= 300, {
    path: ["targetScore"],
    message: "PBT scores are out of 300",
  });

export type ProfileForm = z.infer<typeof profileFormSchema>;

export const loginSchema = z.object({
  email: z.email().max(254),
  next: z.preprocess(emptyToUndefined, z.string().optional()),
});

/** Only same-site relative paths are allowed as post-login redirects (no open redirect). */
export function safeNextPath(next: string | undefined | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/today";
  return next;
}
