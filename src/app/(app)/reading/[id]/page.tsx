import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { McqQuestion, type McqPrompt } from "@/components/exercise/mcq-question";
import { StudyTimer } from "@/components/study/study-timer";
import { Badge } from "@/components/ui/badge";
import { requireOnboardedUser } from "@/server/auth";
import { getReadingExercise } from "@/server/services/content.service";
import { findTask } from "@/server/services/today.service";

export default async function ReadingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ task?: string }> }) {
  const [{ id }, { task: taskParam }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db, user } = await requireOnboardedUser();
  const [data, task] = await Promise.all([getReadingExercise(db, id), findTask(db, user.id, taskParam)]);
  if (!data) notFound();
  const t = await getTranslations("reading");
  const { passage, exercises } = data;
  return (
    <>
      <StudyTimer skill="reading" taskId={task?.id} plannedMinutes={task?.planned_minutes} />
      <PageHeader tone="sky"
        title={passage.title ?? t("title")}
        actions={passage.origin === "ai_generated" ? <Badge variant="outline">{t("aiGenerated")}</Badge> : undefined}
      />
      <article lang="ko" className="mb-6 clay rounded-3xl bg-card p-6 text-xl leading-loose whitespace-pre-line">
        {passage.text_ko}
      </article>
      {passage.source_name ? <p className="-mt-4 mb-6 text-xs text-muted-foreground">{t("source", { source: passage.source_name })}</p> : null}
      {exercises.length === 0 ? (
        <EmptyState title={t("noQuestions")} />
      ) : (
        <div className="flex flex-col gap-3">
          {exercises.filter((e) => e.type === "mcq").map((e, i) => (
            <McqQuestion key={e.id} id={e.id} index={i} prompt={e.prompt as unknown as McqPrompt} />
          ))}
        </div>
      )}
    </>
  );
}
