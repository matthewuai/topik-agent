import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/server/auth";
import { inbox } from "@/server/services/notification.service";
import { markAllReadAction } from "./actions";

export default async function NotificationsPage() {
  const { db, user } = await requireOnboardedUser();
  const items = await inbox(db, user.id);
  const t = await getTranslations("notifications");
  const format = await getFormatter();
  const unread = items.some((n) => !n.read_at);
  return (
    <>
      <PageHeader tone="sun" ko="알림"
        title={t("title")}
        description={t("description")}
        actions={
          unread ? (
            <form action={markAllReadAction}>
              <Button type="submit" variant="outline">{t("markAll")}</Button>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden clay rounded-3xl bg-card">
          {items.map((n) => (
            <li key={n.id}>
              <Link href={n.link ?? "/today"} className="flex items-start gap-3 px-4 py-3 hover:bg-accent">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-primary"}`} aria-label={n.read_at ? undefined : t("unread")} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{n.title}</span>
                  {n.body ? <span className="text-sm text-muted-foreground">{n.body}</span> : null}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{format.dateTime(new Date(n.created_at), { dateStyle: "short", timeStyle: "short" })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
