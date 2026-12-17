import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { ReviewDeck, type DeckCard } from "@/components/vocabulary/review-deck";
import { requireOnboardedUser } from "@/server/auth";
import { getReviewQueue } from "@/server/services/srs.service";
import { findTask } from "@/server/services/today.service";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task: taskParam } = await searchParams;
  const { db, user } = await requireOnboardedUser();
  const [queue, task] = await Promise.all([getReviewQueue(db, user.id, 100), findTask(db, user.id, taskParam)]);
  const t = await getTranslations("review");

  const cards: DeckCard[] = queue.flatMap((c): DeckCard[] => {
    if (c.vocabulary) {
      const extra = [c.vocabulary.pos, c.vocabulary.hanja].filter(Boolean).join(" · ");
      return [{ id: c.id, kind: "vocabulary", front: c.vocabulary.word, back: c.vocabulary.meaning_vi, extra: extra || undefined }];
    }
    if (c.grammar_points) return [{ id: c.id, kind: "grammar", front: c.grammar_points.pattern, back: c.grammar_points.meaning_vi }];
    return [];
  });

  return (
    <>
      <StudyTimer skill={task?.skill ?? "review"} taskId={task?.id} plannedMinutes={task?.planned_minutes} />
      <PageHeader tone="mint" ko="복습" title={t("title")} description={t("description")} />
      {cards.length === 0 ? <EmptyState title={t("emptyTitle")} description={t("emptyBody")} /> : <ReviewDeck cards={cards} />}
    </>
  );
}
