import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { profileDefaults } from "@/components/profile/defaults";
import { ProfileForm } from "@/components/profile/profile-form";
import { requireOnboardedUser } from "@/server/auth";
import { loadProfileWithGoal } from "@/server/services/profile.service";

export default async function SettingsPage() {
  const { db, user, profile } = await requireOnboardedUser();
  const { goal } = await loadProfileWithGoal(db, user.id);
  const t = await getTranslations("settings");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ProfileForm defaults={profileDefaults(profile, goal)} submitLabel={t("save")} />
    </>
  );
}
