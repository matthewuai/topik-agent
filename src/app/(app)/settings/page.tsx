import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { profileDefaults } from "@/components/profile/defaults";
import { ProfileForm } from "@/components/profile/profile-form";
import { PushToggle } from "@/components/settings/push-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { loadProfileWithGoal } from "@/server/services/profile.service";

export default async function SettingsPage() {
  const { db, user, profile } = await requireOnboardedUser();
  const { goal } = await loadProfileWithGoal(db, user.id);
  const t = await getTranslations("settings");
  return (
    <>
      <PageHeader tone="sky" ko="설정" title={t("title")} description={t("description")} />
      <ProfileForm defaults={profileDefaults(profile, goal)} submitLabel={t("save")} />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">{t("push.title")}</CardTitle></CardHeader>
          <CardContent><PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">{t("export.title")}</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">{t("export.body")}</p>
            <Button asChild variant="outline"><a href="/api/export" download>{t("export.download")}</a></Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
