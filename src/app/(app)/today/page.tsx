import { getFormatter, getTranslations } from "next-intl/server";
import { PupBuddy } from "@/components/brand/pup-buddy";
import { EmptyState } from "@/components/common/empty-state";
import { JourneyCard } from "@/components/motivation/journey-card";
import { LevelTile, StreakTile } from "@/components/motivation/streak-level-tiles";
import { WordOfDayCard } from "@/components/motivation/word-of-day";
import { TaskCard } from "@/components/study/task-card";
import { CountUp } from "@/components/motion/count-up";
import { BentoItem } from "@/components/motion/page-transition";
import { VinylProgress } from "@/components/motivation/vinyl-progress";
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

  const trackSkill = nextTask ? t(`skill.${nextTask.skill}`) : null;

  // Bento grid: 2 columns on phones, 6 on desktop. The record player spans two rows.
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
      <BentoItem index={0} className="col-span-2 md:col-span-4">
        <section className="clay relative flex h-full items-center gap-4 overflow-hidden rounded-3xl bg-card p-6">
          <span lang="ko" aria-hidden className="pointer-events-none absolute -right-4 -bottom-10 text-9xl font-black whitespace-nowrap text-foreground/[0.04] select-none">
            화이팅
          </span>
          <div className="relative min-w-0 flex-1">
            <p className="text-sm font-bold text-muted-foreground">{dateLabel}</p>
            <h1 className="mt-1 text-3xl font-black leading-tight md:text-4xl">{t("title")}</h1>
            <p className="mt-1 font-semibold">{nextTask ? t("greeting") : t("allDone")}</p>
            <p lang="ko" className="mt-1 text-sm text-muted-foreground">
              오늘도 화이팅!
            </p>
          </div>
          <PupBuddy
            className="relative h-24 w-28 md:h-32 md:w-40"
            pose={today.tasks.length === 0 ? "sleep" : nextTask ? "wag" : "jump"}
            label={t("petPup")}
          />
        </section>
      </BentoItem>

      <BentoItem index={1} className="col-span-2 md:row-span-2">
        <VinylProgress
          doneMinutes={today.doneMinutes}
          plannedMinutes={today.plannedMinutes}
          labels={{
            title: t("progressLabel"),
            of: t("minutes", { count: today.plannedMinutes }),
            pct: t("percentDone", { pct }),
            nowPlaying: t("nowPlaying"),
            track: nextTask ? `${trackSkill} · ${nextTask.title}` : null,
            sideDone: t("sideDone"),
            play: t("playRecord"),
            pause: t("pauseRecord"),
            hint: t("progress", { done: today.doneMinutes, planned: today.plannedMinutes }) + ". " + t("needleHint"),
          }}
        />
      </BentoItem>

      <BentoItem index={2} className="col-span-1 md:col-span-2">
        <StreakTile streak={motivation.streak} className="h-full" />
      </BentoItem>
      <BentoItem index={3} className="col-span-1 md:col-span-2">
        <LevelTile level={motivation.level} className="h-full" />
      </BentoItem>

      <BentoItem index={4} className="col-span-2 md:col-span-4">
        {today.tasks.length === 0 ? (
          <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
        ) : (
          <section className="clay flex h-full flex-col gap-3 rounded-3xl bg-secondary/70 p-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-lg">{t("tasksTitle")}</h2>
              <span className="flex items-center gap-1 rounded-full bg-sky px-3 py-1 text-xs font-extrabold">
                {t("tasksLabel")}
                <span className="ml-1">
                  <CountUp value={doneCount} />/{today.tasks.length}
                </span>
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {today.tasks.map((task) => (
                <TaskCard key={task.id} task={task} href={taskHref(task)} next={task.id === nextTask?.id} />
              ))}
            </div>
          </section>
        )}
      </BentoItem>

      {word ? (
        <BentoItem index={5} className="col-span-2">
          <WordOfDayCard word={word} />
        </BentoItem>
      ) : null}
      {motivation.journey && plan ? (
        <BentoItem index={6} className="col-span-2 md:col-span-6">
          <JourneyCard journey={motivation.journey} syllabus={motivation.syllabus} startDate={plan.start_date} />
        </BentoItem>
      ) : null}
    </div>
  );
}
