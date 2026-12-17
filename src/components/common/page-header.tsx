import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type HeaderTone = "sun" | "blush" | "mint" | "sky";

const TONE_BG: Record<HeaderTone, string> = { sun: "bg-sun", blush: "bg-blush", mint: "bg-mint", sky: "bg-sky" };

/**
 * Page title. With `tone`, it becomes a pastel hero card with an optional large Korean
 * word (`ko`) as decoration, matching the Today page; without, a plain heading.
 */
export function PageHeader({
  title,
  description,
  actions,
  tone,
  ko,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  tone?: HeaderTone;
  ko?: string;
  children?: ReactNode;
}) {
  if (!tone) {
    return (
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">{title}</h1>
          {description ? <p className="mt-1 font-semibold text-muted-foreground">{description}</p> : null}
        </div>
        {actions}
      </header>
    );
  }
  return (
    <header className={cn("clay relative mb-6 overflow-hidden rounded-3xl p-6", TONE_BG[tone])}>
      {ko ? (
        <span lang="ko" aria-hidden className="pointer-events-none absolute -right-2 -bottom-6 text-8xl font-black text-foreground/[0.07] select-none md:text-9xl">
          {ko}
        </span>
      ) : null}
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {ko ? (
            <p lang="ko" className="text-sm font-extrabold text-foreground/60">
              {ko}
            </p>
          ) : null}
          <h1 className="text-3xl font-black tracking-tight">{title}</h1>
          {description ? <p className="mt-1 font-semibold text-foreground/70">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children ? <div className="relative mt-4">{children}</div> : null}
    </header>
  );
}
