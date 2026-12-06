import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ExamRunner, type ExamItem, type ExamResponse } from "@/components/exam/exam-runner";
import { requireOnboardedUser } from "@/server/auth";
import { getAttemptView } from "@/server/services/mock.service";

export default async function AttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();
  const { db, user } = await requireOnboardedUser();
  const view = await getAttemptView(db, user.id, attemptId);
  if (!view) notFound();
  if (view.attempt.status !== "in_progress") redirect(`/mock-tests/result/${attemptId}`);
  const t = await getTranslations("exam");
  const items: ExamItem[] = view.items.flatMap((i) =>
    i.exercises
      ? [
          {
            id: i.id,
            section: i.section as ExamItem["section"],
            position: i.position,
            points: Number(i.points),
            type: i.exercises.type,
            prompt: (i.exercises.prompt ?? {}) as Record<string, unknown>,
            audioId: i.exercises.audio_id,
            passage: i.exercises.passage_id ? (view.passages.get(i.exercises.passage_id) ?? null) : null,
          },
        ]
      : [],
  );
  const initial = Object.fromEntries(view.answers.map((a) => [a.item_id, a.response])) as Record<string, ExamResponse>;
  return (
    <>
      <PageHeader title={view.test.title} description={t("rules")} />
      <ExamRunner attemptId={attemptId} items={items} initial={initial} remainingSec={view.remainingSec} />
    </>
  );
}
