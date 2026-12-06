import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { TaskCard } from "@/components/study/task-card";
import { Progress } from "@/components/ui/progress";
import { requireOnboardedUser } from "@/server/auth";
import { getToday, taskHref } from "@/server/services/today.service";

export default async function TodayPage() {
  const { db, user, profile } = await requireOnboardedUser();
  const today = await getToday(db, user.id, profile.timezone, profile.daily_minutes);
  const t = await getTranslations("today");
  const format = await getFormatter();
  const pct = today.plannedMinutes ? Math.round((today.doneMinutes / today.plannedMinutes) * 100) : 0;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={format.dateTime(new Date(`${today.date}T12:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}
      />
      {today.tasks.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              {t("progress", { done: today.doneMinutes, planned: today.plannedMinutes })}
            </p>
            <Progress value={pct} aria-label={t("progressLabel")} />
          </div>
          {today.tasks.map((task) => (
            <TaskCard key={task.id} task={task} href={taskHref(task)} />
          ))}
        </div>
      )}
    </>
  );
}
