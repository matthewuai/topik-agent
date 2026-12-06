import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { requireOnboardedUser } from "@/server/auth";
import { listReadingPassages } from "@/server/services/content.service";
import { findTask } from "@/server/services/today.service";

export default async function ReadingListPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task: taskParam } = await searchParams;
  const { db, user } = await requireOnboardedUser();
  const [passages, task] = await Promise.all([listReadingPassages(db), findTask(db, user.id, taskParam)]);
  const t = await getTranslations("reading");
  const tl = await getTranslations("profileForm.level");
  const q = task ? `?task=${task.id}` : "";
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      {passages.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {passages.map((p) => (
            <li key={p.id}>
              <Link href={`/reading/${p.id}${q}`} className="flex flex-col gap-2 rounded-xl border p-4 hover:bg-accent">
                <span lang="ko" className="font-medium">{p.title ?? p.text_ko.slice(0, 20)}</span>
                <span className="flex gap-2">
                  <Badge variant="secondary">{tl(p.level)}</Badge>
                  {p.origin === "ai_generated" ? <Badge variant="outline">{t("aiGenerated")}</Badge> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
