"use client";

import { useState } from "react";

type Day = { date: string; minutes: number };

// Single series (study minutes/day): one hue, no legend box (the title names it), thin bars with
// 4px rounded data-ends on a shared baseline, 2px gaps, dashed target line, hover tooltip, and a
// table view for screen readers / exact values.
export function DailyMinutesChart({ days, target, labels }: { days: Day[]; target: number; labels: { minutes: string; target: string; date: string; table: string } }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(target, ...days.map((d) => d.minutes), 1) * 1.1;
  const pct = (v: number) => `${(v / max) * 100}%`;
  const active = hover === null ? null : days[hover];
  return (
    <figure className="flex flex-col gap-3">
      <div className="relative h-48" onMouseLeave={() => setHover(null)}>
        <div className="absolute inset-x-0 bottom-0 border-t border-border" aria-hidden />
        <div className="absolute inset-x-0 border-t border-dashed border-muted-foreground/60" style={{ bottom: pct(target) }} aria-hidden>
          <span className="absolute -top-5 right-0 text-xs text-muted-foreground">{`${labels.target}: ${target}`}</span>
        </div>
        <div className="absolute inset-0 flex items-end gap-0.5" role="img" aria-label={labels.minutes}>
          {days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className="group flex h-full flex-1 items-end focus:outline-none"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${d.date}: ${d.minutes}`}
            >
              <span
                className={`w-full rounded-t-[4px] ${hover === i ? "bg-primary" : "bg-primary/75"}`}
                style={{ height: d.minutes > 0 ? `max(${pct(d.minutes)}, 2px)` : 0 }}
              />
            </button>
          ))}
        </div>
        {active && hover !== null ? (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border bg-popover px-2 py-1 text-xs shadow-sm"
            style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
          >
            <div className="text-muted-foreground">{active.date}</div>
            <div className="font-medium tabular-nums">{`${active.minutes} ${labels.minutes}`}</div>
          </div>
        ) : null}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{days[0]?.date.slice(5)}</span>
        <span>{days.at(-1)?.date.slice(5)}</span>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">{labels.table}</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead><tr><th className="font-medium">{labels.date}</th><th className="font-medium">{labels.minutes}</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.minutes}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
