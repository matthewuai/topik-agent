import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { StudyTimer } from "@/components/study/study-timer";
import { Card, CardContent } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { findTask } from "@/server/services/today.service";

// Generic study screen for tasks done outside the app's players (e.g. listening with your own
// TOPIK materials until authorized audio is in the library).
export default async function StudyTaskPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const { db, user } = await requireOnboardedUser();
  const task = await findTask(db, user.id, taskId);
  if (!task) notFound();
  const t = await getTranslations("study");
  const p = (task.payload ?? {}) as { source?: string };
  const hint = task.skill === "listening" && p.source === "external" ? t("hint.listeningExternal") : t.has(`hint.${task.skill}`) ? t(`hint.${task.skill}`) : null;
  return (
    <>
      <StudyTimer skill={task.skill} taskId={task.id} plannedMinutes={task.planned_minutes} />
      <PageHeader title={task.title} />
      {hint ? (
        <Card>
          <CardContent className="text-muted-foreground">{hint}</CardContent>
        </Card>
      ) : null}
    </>
  );
}
