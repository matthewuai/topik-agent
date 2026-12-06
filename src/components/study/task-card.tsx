import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { ArrowDot } from "@/components/brand/arrow-dot";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/database-helpers";
import { skillChipClass } from "./skill-style";

export async function TaskCard({ task, href, next = false }: { task: Tables<"daily_tasks">; href: string; next?: boolean }) {
  const t = await getTranslations("today");
  const done = task.status === "done";
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-3xl border-2 bg-card px-4 py-3 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        next ? "border-foreground" : "border-transparent",
        done && "opacity-60",
      )}
    >
      <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-extrabold text-foreground", skillChipClass(task.skill))}>
        {t(`skill.${task.skill}`)}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-bold", done && "line-through")}>{task.title}</p>
        <p className="text-xs font-semibold text-muted-foreground">
          {t("minutes", { count: task.planned_minutes })} · {t(`status.${task.status}`)}
        </p>
      </div>
      {done ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mint" aria-hidden>
          <Check className="size-4" strokeWidth={3} />
        </span>
      ) : next ? (
        <span className="flex shrink-0 items-center gap-2 rounded-full bg-primary py-1.5 pr-3.5 pl-4 text-sm font-bold text-primary-foreground">
          {t("start")}
          <ArrowDot />
        </span>
      ) : null}
    </Link>
  );
}
