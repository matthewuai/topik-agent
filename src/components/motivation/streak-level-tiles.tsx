import { getTranslations } from "next-intl/server";
import { Flame, Sparkles } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Motivation } from "@/server/services/motivation.service";

export async function StreakTile({ streak, className }: { streak: Motivation["streak"]; className?: string }) {
  const t = await getTranslations("motivation");
  const hint = streak.activeToday ? t("streakSafe") : streak.current > 0 ? t("streakKeep", { count: streak.current }) : t("streakStart");
  return (
    <div className={cn("clay flex flex-col gap-1 rounded-3xl bg-sun p-4", className)}>
      <span className="text-xs font-bold">{t("streak")}</span>
      <span className="flex items-center gap-1.5 text-2xl font-black tabular-nums">
        <Flame
          className={cn("size-6 shrink-0", streak.activeToday ? "animate-[flicker_2.4s_ease-in-out_infinite] fill-orange-400 text-orange-600" : "text-foreground/40")}
          aria-hidden
        />
        <span className="sr-only">{t("streakDays", { count: streak.current })}</span>
        <span aria-hidden className="flex items-baseline gap-1.5">
          <CountUp value={streak.current} />
          <span className="text-base font-extrabold">{t("streakUnit", { count: streak.current })}</span>
        </span>
      </span>
      <span className="text-xs font-semibold">{hint}</span>
      <span className="text-[11px] font-semibold text-foreground/60">{t("bestStreak", { count: streak.best })}</span>
    </div>
  );
}

export async function LevelTile({ level, className }: { level: Motivation["level"]; className?: string }) {
  const t = await getTranslations("motivation");
  return (
    <div className={cn("clay flex flex-col gap-1 rounded-3xl bg-mint p-4", className)}>
      <span className="text-xs font-bold">
        {t(`rank.${level.rank.id}`)} · <span lang="ko">{level.rank.ko}</span>
      </span>
      <span className="flex items-center gap-1.5 text-2xl font-black tabular-nums">
        <Sparkles className="size-6 shrink-0" aria-hidden />
        <span className="sr-only">{t("level", { level: level.level })}</span>
        <span aria-hidden className="flex items-baseline gap-1.5">
          <span className="text-base font-extrabold">{t("level", { level: "" }).trim()}</span>
          <CountUp value={level.level} />
        </span>
      </span>
      <Progress
        value={Math.round(level.progress * 100)}
        className="h-2.5 bg-card"
        aria-label={t("xpToNext", { n: level.nextLevelXp - level.xp, level: level.level + 1 })}
      />
      <span className="text-xs font-semibold tabular-nums">
        {t("xp", { xp: level.xp.toLocaleString() })} · {t("xpToNext", { n: level.nextLevelXp - level.xp, level: level.level + 1 })}
      </span>
    </div>
  );
}
