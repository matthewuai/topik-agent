import { getFormatter, getTranslations } from "next-intl/server";
import { Mascot } from "@/components/brand/mascot";
import { EmptyState } from "@/components/common/empty-state";
import { JourneyCard } from "@/components/motivation/journey-card";
import { LevelTile, StreakTile } from "@/components/motivation/streak-level-tiles";
import { WordOfDayCard } from "@/components/motivation/word-of-day";
import { TaskCard } from "@/components/study/task-card";
import { Progress } from "@/components/ui/progress";
import { requireOnboardedUser } from "@/server/auth";
import { getMotivation, getWordOfDay } from "@/server/services/motivation.service";
import { getActivePlan } from "@/server/repositories/plan.repository";
import { getToday, taskHref } from "@/server/services/today.service";

export default async function TodayPage() {
  const { db, user, profile } = await requireOnboardedUser();
  // Tasks first: ensureDailyTasks may create today's plan rows that the motivation stats read.
  const today = await getToday(db, user.id, profile.timezone, profile.daily_minutes);
  const [motivation, word, plan] = await Promise.all([getMotivation(db, profile), getWordOfDay(db, profile), getActivePlan(db, user.id)]);
  const t = await getTranslations("today");
  const format = await getFormatter();
  const pct = today.plannedMinutes ? Math.round((today.doneMinutes / today.plannedMinutes) * 100) : 0;
  const doneCount = today.tasks.filter((task) => task.status === "done").length;
  const nextTask = today.tasks.find((task) => task.status !== "done" && task.status !== "skipped");
  const dateLabel = format.dateTime(new Date(`${today.date}T12:00:00Z`), { dateStyle: "full", timeZone: "UTC" });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center gap-4 rounded-3xl bg-card p-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-muted-foreground">{dateLabel}</p>
          <h1 className="mt-1 text-3xl font-black leading-tight">{t("title")}</h1>
          <p className="mt-1 font-semibold">{nextTask ? t("greeting") : t("allDone")}</p>
          <p lang="ko" className="mt-1 text-sm text-muted-foreground">
            오늘도 화이팅!
          </p>
        </div>
        <Mascot className="size-24 md:size-32" mood={nextTask ? "happy" : "calm"} />
      </section>

      <div className="grid grid-cols-2 gap-3">
        <StreakTile streak={motivation.streak} />
        <LevelTile level={motivation.level} />
      </div>

      {today.tasks.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2 rounded-3xl bg-sun p-4">
              <span className="text-xs font-bold">{t("progressLabel")}</span>
              <span className="text-2xl font-black tabular-nums">
                {today.doneMinutes}
                <span className="text-sm font-bold"> / {t("minutes", { count: today.plannedMinutes })}</span>
              </span>
              <Progress value={pct} aria-label={t("progress", { done: today.doneMinutes, planned: today.plannedMinutes })} className="h-2.5 bg-card" />
            </div>
            <div className="flex flex-col gap-2 rounded-3xl bg-sky p-4">
              <span className="text-xs font-bold">{t("tasksLabel")}</span>
              <span className="text-2xl font-black tabular-nums">
                {doneCount}
                <span className="text-sm font-bold"> / {today.tasks.length}</span>
              </span>
              <span className="text-xs font-bold">{t("percentDone", { pct })}</span>
            </div>
          </div>
          <h2 className="px-1 pt-2 text-lg">{t("tasksTitle")}</h2>
          <div className="flex flex-col gap-2">
            {today.tasks.map((task) => (
              <TaskCard key={task.id} task={task} href={taskHref(task)} next={task.id === nextTask?.id} />
            ))}
          </div>
        </>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {word ? <WordOfDayCard word={word} /> : null}
        {motivation.journey && plan ? <JourneyCard journey={motivation.journey} syllabus={motivation.syllabus} startDate={plan.start_date} /> : null}
      </div>
    </div>
  );
}
