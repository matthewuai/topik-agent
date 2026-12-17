import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { BadgeGrid } from "@/components/motivation/badge-grid";
import { LevelTile, StreakTile } from "@/components/motivation/streak-level-tiles";
import { StudyHeatmap } from "@/components/motivation/study-heatmap";
import { DailyMinutesChart } from "@/components/progress/daily-minutes-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { getMotivation } from "@/server/services/motivation.service";
import { listSnapshots, progressStats } from "@/server/services/progress.service";

const TILE_BG = ["bg-sun", "bg-blush", "bg-mint", "bg-sky"] as const;
const SKILLS = ["vocabulary", "grammar", "listening", "reading", "writing", "review"] as const;

export default async function ProgressPage() {
  const { db, user, profile } = await requireOnboardedUser();
  const [week, month, weekly, motivation] = await Promise.all([
    progressStats(db, user.id, profile.timezone, 7),
    progressStats(db, user.id, profile.timezone, 28),
    listSnapshots(db, user.id, "week", 8),
    getMotivation(db, profile),
  ]);
  const t = await getTranslations("progress");
  const ts = await getTranslations("today.skill");
  const maxSkill = Math.max(1, ...SKILLS.map((s) => week.minutesBySkill[s]));
  const tiles = [
    [t("minutes7"), `${week.totalMinutes}`, t("ofTarget", { target: profile.daily_minutes * 7 })],
    [t("reviews7"), `${week.reviews.total}`, t("tasksDone", { done: week.tasksDone, total: week.tasksTotal })],
    [t("words"), `${week.wordsKnown}`, t("grammarKnown", { n: week.grammarKnown })],
    [t("mock"), week.latestMock ? `${week.latestMock.total}` : "–", week.latestMock ? week.latestMock.format.toUpperCase() : t("noMock")],
  ] as const;
  return (
    <>
      <PageHeader tone="sun" ko="성장" title={t("title")} description={t("description")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value, sub], i) => (
          <Card key={label} className={`gap-1 border-0 py-4 ${TILE_BG[i % TILE_BG.length]}`}>
            <CardContent className="flex flex-col gap-1 px-4">
              <span className="text-xs font-bold">{label}</span>
              <span className="text-3xl font-black tabular-nums">{value}</span>
              <span className="text-xs font-semibold">{sub}</span>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <StreakTile streak={motivation.streak} />
        <LevelTile level={motivation.level} />
      </div>
      <div className="mt-6 flex flex-col gap-6">
        <StudyHeatmap weeks={motivation.heatmap} activeDays={motivation.totals.activeDays} />
        <BadgeGrid items={motivation.badges} totals={motivation.totals} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">{t("dailyTitle")}</CardTitle></CardHeader>
          <CardContent>
            <DailyMinutesChart
              days={month.daily}
              target={profile.daily_minutes}
              labels={{ minutes: t("minutesUnit"), target: t("target"), date: t("date"), table: t("showTable") }}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">{t("skillsTitle")}</CardTitle></CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {SKILLS.map((s) => {
                const acc = week.accuracyBySkill[s];
                return (
                  <li key={s} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3 text-sm">
                    <span>{ts(s)}</span>
                    <span className="h-3 rounded-r-[4px] bg-primary/75" style={{ width: `${(week.minutesBySkill[s] / maxSkill) * 100}%`, minWidth: week.minutesBySkill[s] ? 2 : 0 }} />
                    <span className="tabular-nums text-muted-foreground">
                      {`${week.minutesBySkill[s]} ${t("minutesUnit")}`}
                      {acc != null ? ` · ${Math.round(acc * 100)}%` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">{t("skillsNote", { reviews: week.reviews.total, done: week.tasksDone, total: week.tasksTotal })}</p>
          </CardContent>
        </Card>
      </div>
      <section className="mt-6 flex flex-col gap-3">
        <h2 className="font-semibold">{t("weeklyTitle")}</h2>
        {weekly.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noWeekly")}</p>
        ) : (
          weekly.map((w) => (
            <Card key={w.id} className="py-4">
              <CardContent className="flex flex-col gap-2 px-4">
                <span className="text-sm font-medium">{t("weekOf", { date: w.period_start })}</span>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{w.summary_vi ?? t("reportPending")}</p>
              </CardContent>
            </Card>
          ))
        )}
      </section>
    </>
  );
}
