import { getFormatter, getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import type { HeatCell } from "@/server/domain/motivation";

const LEVEL_BG = ["bg-muted", "bg-mint/50", "bg-mint", "bg-[#a3c48f]", "bg-[#6f9a5c]"] as const;

export async function StudyHeatmap({ weeks, activeDays }: { weeks: HeatCell[][]; activeDays: number }) {
  const t = await getTranslations("motivation");
  const format = await getFormatter();
  const label = (date: string) => format.dateTime(new Date(`${date}T12:00:00Z`), { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <section className="flex flex-col gap-3 clay rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black">{t("heatmap")}</h2>
        <span className="text-xs font-bold text-muted-foreground">{t("activeDays", { count: activeDays })}</span>
      </div>
      <div>
        <div className="flex gap-[3px]" role="img" aria-label={`${t("heatmap")}: ${t("activeDays", { count: activeDays })}`}>
          {weeks.map((week) => (
            <div key={week[0]?.date} className="flex min-w-0 flex-1 flex-col gap-[3px]">
              {week.map((c) => (
                <span
                  key={c.date}
                  title={c.future ? undefined : t("heatmapCell", { date: label(c.date), minutes: c.minutes })}
                  className={cn("aspect-square w-full rounded-[3px]", c.future ? "bg-transparent" : LEVEL_BG[c.level])}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-end gap-1 text-[11px] font-bold text-muted-foreground" aria-hidden>
        {t("heatmapLegendLess")}
        {LEVEL_BG.map((bg) => (
          <span key={bg} className={cn("size-3 rounded-[3px]", bg)} />
        ))}
        {t("heatmapLegendMore")}
      </div>
    </section>
  );
}
