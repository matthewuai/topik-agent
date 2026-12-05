import "server-only";
import type { ProfileForm } from "@/schemas/profile";
import type { Db } from "@/server/supabase-types";
import { ensurePlan } from "@/server/services/plan.service";
import { getActiveGoal, getProfile, updateProfile, upsertActiveGoal } from "@/server/repositories/profile.repository";

export async function loadProfileWithGoal(db: Db, userId: string) {
  const [profile, goal] = await Promise.all([getProfile(db, userId), getActiveGoal(db, userId)]);
  return { profile, goal };
}

/** Saves onboarding/settings. The first save marks the learner as onboarded. */
export async function saveProfileForm(db: Db, userId: string, form: ProfileForm, markOnboarded: boolean) {
  await upsertActiveGoal(db, userId, {
    target_level: form.targetLevel,
    exam_format: form.examFormat,
    target_score: form.targetScore ?? null,
    exam_date: form.examDate ?? null,
    gks_intake: form.gksIntake ?? null,
  });
  await updateProfile(db, userId, {
    display_name: form.displayName,
    ui_locale: form.uiLocale,
    timezone: form.timezone,
    daily_minutes: form.dailyMinutes,
    reminder_time: form.reminderTime,
    current_level: form.currentLevel,
    exam_format: form.examFormat,
    ...(markOnboarded ? { onboarded_at: new Date().toISOString() } : {}),
  });
  if (markOnboarded) await ensurePlan(db, userId, form.timezone);
}

export async function loadProfile(db: Db, userId: string) {
  return getProfile(db, userId);
}
