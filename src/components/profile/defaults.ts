import type { Tables } from "@/types/database-helpers";
import type { ProfileDefaults } from "./profile-form";

export function profileDefaults(profile: Tables<"profiles">, goal: Tables<"learning_goals"> | null): ProfileDefaults {
  return {
    displayName: profile.display_name ?? "",
    uiLocale: profile.ui_locale,
    timezone: profile.timezone,
    dailyMinutes: profile.daily_minutes,
    reminderTime: profile.reminder_time.slice(0, 5),
    currentLevel: profile.current_level,
    examFormat: goal?.exam_format ?? profile.exam_format,
    targetLevel: goal?.target_level ?? "topik2_4",
    examDate: goal?.exam_date ?? "",
    targetScore: goal?.target_score != null ? String(goal.target_score) : "",
    gksIntake: goal?.gks_intake ?? "",
  };
}
