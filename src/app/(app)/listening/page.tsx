import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { requireOnboardedUser } from "@/server/auth";
import { listPublishedAudio } from "@/server/services/listening.service";

export default async function ListeningListPage() {
  const { db } = await requireOnboardedUser();
  const items = await listPublishedAudio(db);
  const t = await getTranslations("listening");
  const tl = await getTranslations("profileForm.level");
  return (
    <>
      <PageHeader tone="sky" ko="듣기" title={t("title")} description={t("description")} />
      {items.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((a) => (
            <li key={a.id}>
              <Link href={`/listening/${a.id}`} className="flex flex-col gap-2 clay lift rounded-3xl bg-card p-4 hover:bg-accent">
                <span className="font-medium">{a.title}</span>
                <span className="text-xs text-muted-foreground">{a.source_name}</span>
                <Badge variant="secondary" className="self-start">{tl(a.level)}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
