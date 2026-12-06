import { CheckCircle2, CircleAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { testNotificationAction } from "@/components/admin/actions";
import { KeyGenerator } from "@/components/admin/key-generator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/server/auth";
import { configStatus } from "@/server/services/setup.service";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  await requireAdmin();
  const s = configStatus();
  const t = await getTranslations("admin.setup");
  const items = [
    ["SUPABASE_SERVICE_ROLE_KEY", s.serviceRole, t("needServiceRole")],
    ["CRON_SECRET", s.cronSecret, t("needCron")],
    ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", s.vapidPublic, t("needPush")],
    ["VAPID_PRIVATE_KEY", s.vapidPrivate, t("needPush")],
    ["VAPID_SUBJECT", s.vapidSubject, t("optional")],
  ] as const;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">{t("status")}</CardTitle></CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2 text-sm">
            {items.map(([name, ok, hint]) => (
              <li key={name} className="flex items-center gap-2">
                {ok ? <CheckCircle2 className="size-4 text-primary" aria-label={t("set")} /> : <CircleAlert className="size-4 text-destructive" aria-label={t("missing")} />}
                <code className="text-xs">{name}</code>
                <span className="text-muted-foreground">{ok ? t("set") : `${t("missing")}: ${hint}`}</span>
              </li>
            ))}
          </ul>
          <form action={testNotificationAction} className="mt-4">
            <Button type="submit" variant="outline">{t("testNotification")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">{t("generator")}</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{t("generatorHelp")}</p>
          <KeyGenerator />
        </CardContent>
      </Card>
    </div>
  );
}
