import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { requireOnboardedUser } from "@/server/auth";
import { listGrammarWithProgress } from "@/server/services/content.service";
import { findTask } from "@/server/services/today.service";

export default async function GrammarListPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task: taskParam } = await searchParams;
  const { db, user } = await requireOnboardedUser();
  const [points, task] = await Promise.all([listGrammarWithProgress(db, user.id), findTask(db, user.id, taskParam)]);
  const t = await getTranslations("grammar");
  const tl = await getTranslations("profileForm.level");
  const q = task ? `?task=${task.id}` : "";
  return (
    <>
      {task ? <StudyTimer skill="grammar" taskId={task.id} plannedMinutes={task.planned_minutes} /> : null}
      <PageHeader title={t("title")} description={t("learnedCount", { learned: points.filter((p) => p.learned).length, total: points.length })} />
      {points.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {points.map((g) => (
            <li key={g.id}>
              <Link href={`/grammar/${g.slug}${q}`} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
                <span lang="ko" className="w-48 shrink-0 font-medium">
                  {g.pattern}
                </span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{g.meaning_vi}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">{tl(g.level)}</span>
                {g.learned ? <CheckCircle2 className="size-4 text-primary" aria-label={t("learned")} /> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
