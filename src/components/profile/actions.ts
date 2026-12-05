"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE } from "@/i18n/config";
import { profileFormSchema } from "@/schemas/profile";
import { requireUser } from "@/server/auth";
import { saveProfileForm } from "@/server/services/profile.service";

export type ProfileFormState = { status: "idle" | "saved" | "error"; fields?: string[] };

export async function saveProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const parsed = profileFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  }
  const { db, user, profile } = await requireUser();
  const firstTime = !profile.onboarded_at;
  await saveProfileForm(db, user.id, parsed.data, firstTime);
  (await cookies()).set(LOCALE_COOKIE, parsed.data.uiLocale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  if (firstTime) redirect("/today");
  return { status: "saved" };
}
