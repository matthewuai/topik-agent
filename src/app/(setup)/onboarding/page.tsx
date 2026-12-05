import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { profileDefaults } from "@/components/profile/defaults";
import { ProfileForm } from "@/components/profile/profile-form";
import { requireUser } from "@/server/auth";
import { loadProfileWithGoal } from "@/server/services/profile.service";

export default async function OnboardingPage() {
  const { db, user, profile } = await requireUser();
  if (profile.onboarded_at) redirect("/today");
  const { goal } = await loadProfileWithGoal(db, user.id);
  const t = await getTranslations("onboarding");
  // Defaults reflect the decisions already made for this learner: IBT, level 4, GKS 2028.
  const defaults = { ...profileDefaults(profile, goal), targetScore: goal ? profileDefaults(profile, goal).targetScore : "320", gksIntake: goal?.gks_intake ?? "2028-embassy" };
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <PageHeader title={t("title")} description={t("description")} />
      <ProfileForm defaults={defaults} submitLabel={t("submit")} />
    </main>
  );
}
