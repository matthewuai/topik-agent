import { z } from "zod";

export const gksFactFormSchema = z.object({
  intake: z.string().trim().min(1).max(40),
  kind: z.enum(["deadline", "requirement", "document", "info"]),
  title_vi: z.string().trim().min(1).max(200),
  body_vi: z.string().trim().max(2000).optional(),
  fact_date: z.union([z.iso.date(), z.literal("")]).optional(),
  source_url: z.url({ protocol: /^https$/ }),
  verified: z.literal("on").optional(),
});
export type GksFactForm = z.infer<typeof gksFactFormSchema>;

export const checklistItemSchema = z.object({ title: z.string().trim().min(1).max(200) });
export const uuidSchema = z.uuid();
