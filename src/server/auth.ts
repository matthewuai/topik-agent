import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUserId } from "@/lib/supabase/claims";
import { getProfile, type Profile } from "@/server/repositories/profile.repository";

/** Signed-in user + profile for server components/actions. Redirects to /login otherwise. */
export const requireUser = cache(async () => {
  const db = await createClient();
  const user = await currentUserId(db);
  if (!user) redirect("/login");
  const profile = await getProfile(db, user.id);
  if (!profile) redirect("/login");
  return { db, user, profile };
});

/** Same as requireUser, and sends learners who have not finished onboarding there first. */
export async function requireOnboardedUser(): Promise<Awaited<ReturnType<typeof requireUser>> & { profile: Profile }> {
  const ctx = await requireUser();
  if (!ctx.profile.onboarded_at) redirect("/onboarding");
  return ctx;
}

export async function requireAdmin() {
  const ctx = await requireUser();
  if (ctx.profile.role !== "admin") redirect("/today");
  return ctx;
}
