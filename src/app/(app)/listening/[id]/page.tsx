import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SecureAudioPlayer } from "@/components/audio/secure-audio-player";
import { TranscriptToggle } from "@/components/audio/transcript-toggle";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { McqQuestion, type McqPrompt } from "@/components/exercise/mcq-question";
import { StudyTimer } from "@/components/study/study-timer";
import { requireOnboardedUser } from "@/server/auth";
import { getListeningItem } from "@/server/services/listening.service";
import { findTask } from "@/server/services/today.service";

export default async function ListeningPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ task?: string }> }) {
  const [{ id }, { task: taskParam }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db, user } = await requireOnboardedUser();
  const [item, task] = await Promise.all([getListeningItem(db, id), findTask(db, user.id, taskParam)]);
  if (!item) notFound();
  const t = await getTranslations("listening");
  const { audio, exercises } = item;
  return (
    <>
      <StudyTimer skill="listening" taskId={task?.id} plannedMinutes={task?.planned_minutes} />
      <PageHeader tone="sky" title={audio.title} description={t("source", { source: audio.source_name })} />
      <div className="flex flex-col gap-4">
        <SecureAudioPlayer audioId={audio.id} />
        {exercises.length === 0 ? (
          <EmptyState title={t("noQuestions")} />
        ) : (
          exercises.map((e, i) => <McqQuestion key={e.id} id={e.id} index={i} prompt={e.prompt as unknown as McqPrompt} />)
        )}
        {audio.transcript ? <TranscriptToggle transcript={audio.transcript} /> : null}
      </div>
    </>
  );
}
