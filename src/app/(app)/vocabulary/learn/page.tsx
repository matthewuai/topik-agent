import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { LearnWords } from "@/components/vocabulary/learn-words";
import { requireOnboardedUser } from "@/server/auth";
import { nextNewWords } from "@/server/services/srs.service";
import { findTask } from "@/server/services/today.service";

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task: taskParam } = await searchParams;
  const { db, user, profile } = await requireOnboardedUser();
  const task = await findTask(db, user.id, taskParam);
  const payload = (task?.payload ?? {}) as { new_words?: number };
  const count = Math.min(50, Math.max(1, payload.new_words ?? 10));
  const words = await nextNewWords(db, user.id, profile.current_level, count);
  const t = await getTranslations("learn");

  return (
    <>
      <StudyTimer skill="vocabulary" taskId={task?.id} plannedMinutes={task?.planned_minutes} />
      <PageHeader tone="mint" ko="새 단어" title={t("title")} description={t("description", { count: words.length })} />
      {words.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <LearnWords
          taskId={task?.id}
          words={words.map((w) => {
            const ex = Array.isArray(w.examples) ? (w.examples[0] as { ko?: string; vi?: string } | undefined) : undefined;
            return { id: w.id, word: w.word, meaning: w.meaning_vi, pos: w.pos, example: ex?.ko && ex.vi ? { ko: ex.ko, vi: ex.vi } : undefined };
          })}
        />
      )}
    </>
  );
}
