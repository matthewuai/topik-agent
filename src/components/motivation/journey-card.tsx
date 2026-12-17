import { getLocale, getTranslations } from "next-intl/server";
import { Mascot } from "@/components/brand/mascot";
import type { Motivation } from "@/server/services/motivation.service";

const PHASES = [
  { week: 0, label: "TOPIK 1" },
  { week: 8, label: "TOPIK 2" },
  { week: 16, label: "TOPIK 3" },
  { week: 26, label: "TOPIK 4" },
] as const;
const MOCK_WEEKS = [12, 24, 30, 33, 35] as const;

/** 36-week road: phase ticks, dots on mock-test weeks, Tteok standing on the current week. */
export async function JourneyCard({ journey, syllabus, startDate }: { journey: NonNullable<Motivation["journey"]>; syllabus: Motivation["syllabus"]; startDate: string }) {
  const t = await getTranslations("motivation");
  const locale = await getLocale();
  const pct = Math.round(journey.progress * 1000) / 10;
  // Week offsets match the seeded 36-week syllabus (phases end at weeks 8, 16, 26, 36).
  const at = (w: number) => `${(w / 36) * 100}%`;
  const theme = syllabus ? (locale === "en" ? syllabus.theme_en : syllabus.theme_vi) : null;
  return (
    <section className="clay flex h-full flex-col gap-3 rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="w-fit rounded-full bg-sky px-3 py-1 text-xs font-extrabold">{t("journey", { total: journey.totalWeeks })}</span>
        <span className="text-sm font-black tabular-nums">{t("journeyWeek", { week: journey.week, total: journey.totalWeeks })}</span>
      </div>
      <div className="relative mt-8 mb-2 h-3 rounded-full bg-muted">
        <div className="h-full rounded-full bg-gradient-to-r from-mint via-sky to-blush" style={{ width: `${pct}%` }} />
        {PHASES.slice(1).map((p) => (
          <span key={p.week} className="absolute top-1/2 h-5 w-0.5 -translate-y-1/2 rounded bg-foreground/40" style={{ left: at(p.week) }} aria-hidden />
        ))}
        {MOCK_WEEKS.map((w) => (
          <span key={w} className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground" style={{ left: at(w - 0.5) }} aria-hidden />
        ))}
        <span className="absolute -top-9 -translate-x-1/2" style={{ left: `${Math.min(96, Math.max(4, pct))}%` }}>
          <Mascot className="size-10" mood="happy" />
        </span>
      </div>
      <div className="relative h-4 text-[11px] font-bold text-muted-foreground" aria-hidden>
        {PHASES.map((p) => (
          <span key={p.week} className="absolute" style={{ left: at(p.week) }}>
            {p.label}
          </span>
        ))}
      </div>
      {!journey.started ? (
        <p className="text-sm font-semibold">{t("journeyNotStarted", { date: startDate })}</p>
      ) : journey.finished ? (
        <p className="text-sm font-semibold">{t("journeyDone")}</p>
      ) : theme ? (
        <p className="text-sm">
          <span className="font-bold">{t("theme")}:</span> {theme}
        </p>
      ) : null}
      <p className="text-sm font-bold">{journey.daysToExam != null ? t("daysToExam", { count: journey.daysToExam }) : t("noExamDate")}</p>
    </section>
  );
}
