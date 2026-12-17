import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { WritingForm } from "@/components/writing/writing-form";
import { requireOnboardedUser } from "@/server/auth";
import { findTask } from "@/server/services/today.service";

export default async function NewWritingPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task: taskParam } = await searchParams;
  const { db, user, profile } = await requireOnboardedUser();
  const task = await findTask(db, user.id, taskParam);
  const t = await getTranslations("writing");
  const level1 = profile.current_level.startsWith("topik1");
  return (
    <>
      {task ? <StudyTimer skill="writing" taskId={task.id} plannedMinutes={task.planned_minutes} /> : null}
      <PageHeader tone="sun" ko="쓰기" title={t("new")} description={t("newDescription")} />
      <WritingForm defaultType={level1 ? "writing_51_52" : profile.exam_format === "ibt" ? "writing_ibt_short" : "writing_53"} />
    </>
  );
}
