import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { levelChipClass } from "@/components/study/level-style";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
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
  const groups = new Map<string, typeof points>();
  for (const p of points) groups.set(p.level, [...(groups.get(p.level) ?? []), p]);
  return (
    <>
      {task ? <StudyTimer skill="grammar" taskId={task.id} plannedMinutes={task.planned_minutes} /> : null}
      <PageHeader tone="blush" ko="문법" title={t("title")} description={t("learnedCount", { learned: points.filter((p) => p.learned).length, total: points.length })} />
      {points.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="flex flex-col gap-6">
          {[...groups].map(([level, items]) => {
            const learned = items.filter((g) => g.learned).length;
            return (
              <section key={level} className="flex flex-col gap-2" aria-labelledby={`lv-${level}`}>
                <div className="flex items-center gap-3 px-1">
                  <h2 id={`lv-${level}`} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-extrabold", levelChipClass(level))}>
                    {tl(level)}
                  </h2>
                  <Progress value={(learned / items.length) * 100} className="h-2 bg-card" aria-label={t("learnedCount", { learned, total: items.length })} />
                  <span className="shrink-0 text-xs font-bold tabular-nums text-muted-foreground">
                    {learned}/{items.length}
                  </span>
                </div>
                <ul className="grid gap-2 md:grid-cols-2">
                  {items.map((g) => (
                    <li key={g.id}>
                      <Link
                        href={`/grammar/${g.slug}${q}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl bg-card px-4 py-3 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                          g.learned && "bg-card/70",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <p lang="ko" className="truncate font-extrabold">
                            {g.pattern}
                          </p>
                          <p className="truncate text-sm font-semibold text-muted-foreground">{g.meaning_vi}</p>
                        </div>
                        {g.learned ? (
                          <CheckCircle2 className="size-5 shrink-0 fill-mint text-foreground" aria-label={t("learned")} />
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
