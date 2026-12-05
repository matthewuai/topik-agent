"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, safeNextPath } from "@/schemas/profile";

export type LoginState = { status: "idle" | "sent" | "error"; message?: "invalid_email" | "send_failed" };

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : publicEnv().NEXT_PUBLIC_SITE_URL;
}

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), next: formData.get("next") });
  if (!parsed.success) return { status: "error", message: "invalid_email" };

  const next = safeNextPath(parsed.data.next);
  const db = await createClient();
  const { error } = await db.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    console.error("magic link failed", error.message);
    return { status: "error", message: "send_failed" };
  }
  return { status: "sent" };
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNextPath(typeof formData.get("next") === "string" ? String(formData.get("next")) : undefined);
  const db = await createClient();
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}
