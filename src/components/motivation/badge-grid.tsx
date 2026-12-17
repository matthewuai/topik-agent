import { getTranslations } from "next-intl/server";
import { Award, BookOpenCheck, CalendarCheck, Clock, Crown, Flame, Footprints, GraduationCap, Library, Repeat, Target, Trophy, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BadgeId, BadgeState } from "@/server/domain/motivation";

const ICON: Record<BadgeId, LucideIcon> = {
  first_step: Footprints,
  streak_3: Flame,
  streak_7: CalendarCheck,
  streak_30: Zap,
  streak_100: Crown,
  hours_10: Clock,
  hours_100: Trophy,
  reviews_100: Repeat,
  reviews_1000: Award,
  correct_100: Target,
  tasks_50: BookOpenCheck,
  words_500: Library,
  words_2000: GraduationCap,
  first_mock: Award,
};
const TINT = ["bg-sun", "bg-blush", "bg-mint", "bg-sky"] as const;

export async function BadgeGrid({ items, totals }: { items: BadgeState[]; totals: { minutes: number; reviews: number; correct: number } }) {
  const t = await getTranslations("motivation");
  const earned = items.filter((b) => b.earned).length;
  return (
    <section className="flex flex-col gap-3 clay rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black">{t("badges")}</h2>
        <span className="text-xs font-bold text-muted-foreground">{t("badgesEarned", { earned, total: items.length })}</span>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((b, i) => {
          const Icon = ICON[b.id];
          return (
            <li key={b.id} className={cn("flex items-center gap-3 rounded-2xl p-3", b.earned ? TINT[i % TINT.length] : "bg-muted")}>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", b.earned ? "bg-card" : "bg-card/60 text-foreground/40")}>
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className={cn("truncate text-sm font-extrabold", !b.earned && "text-foreground/60")}>{t(`badge.${b.id}.name`)}</p>
                <p className="line-clamp-2 text-[11px] leading-snug font-semibold text-foreground/60">
                  {b.earned ? `${t("earned")} · ${t(`badge.${b.id}.desc`)}` : `${t(`badge.${b.id}.desc`)} · ${t("progressOf", { value: b.value, target: b.target })}`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("totals", totals)}</p>
    </section>
  );
}
