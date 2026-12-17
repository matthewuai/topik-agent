import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { levelChipClass } from "@/components/study/level-style";
import { cn } from "@/lib/utils";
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
      <PageHeader tone="sky" ko="읽기" title={t("title")} description={t("description")} />
      {passages.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {passages.map((p) => (
            <li key={p.id}>
              <Link
                href={`/reading/${p.id}${q}`}
                className="flex h-full overflow-hidden rounded-3xl bg-card transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className={cn("w-2 shrink-0", levelChipClass(p.level))} aria-hidden />
                <span className="flex flex-1 flex-col gap-2 p-4">
                  <span lang="ko" className="text-lg font-extrabold">{p.title ?? p.text_ko.slice(0, 20)}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-extrabold", levelChipClass(p.level))}>{tl(p.level)}</span>
                    <span className="text-xs font-bold text-muted-foreground">{t("chars", { count: p.text_ko.length })}</span>
                    {p.origin === "ai_generated" ? <Badge variant="outline">{t("aiGenerated")}</Badge> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
