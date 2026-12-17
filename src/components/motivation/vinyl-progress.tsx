"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { cn } from "@/lib/utils";

// Geometry (viewBox 240×220): record centred at (105,115), tonearm pivot at (215,25), arm 150 long.
// At 0° the stylus rests off the record; 15.5° sits on the outer groove, 34° on the inner one.
const REST = 0;
const OUTER = 15.5;
const INNER = 34;
const GROOVES = [88, 80, 72, 64, 56, 48];

export type VinylLabels = {
  title: string;
  of: string;
  pct: string;
  nowPlaying: string;
  track: string | null;
  sideDone: string;
  play: string;
  pause: string;
  hint: string;
};

/**
 * Today's progress as a record player: the record spins while today's plan is in progress,
 * and the tonearm travels from the outer to the inner groove as study minutes add up.
 * Purely visual: it plays no audio (see content rules, ADR-0026).
 */
export function VinylProgress({ doneMinutes, plannedMinutes, labels, className }: { doneMinutes: number; plannedMinutes: number; labels: VinylLabels; className?: string }) {
  const reduce = useReducedMotion();
  const ratio = plannedMinutes > 0 ? Math.min(1, doneMinutes / plannedMinutes) : 0;
  const finished = plannedMinutes > 0 && ratio >= 1;
  const [playing, setPlaying] = useState(!finished);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const spinning = mounted && playing && !finished && !reduce;
  const armAngle = !mounted || finished || !playing ? REST : OUTER + (INNER - OUTER) * ratio;
  const pct = Math.round(ratio * 100);

  return (
    <section className={cn("clay flex h-full flex-col gap-4 rounded-3xl bg-blush p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="w-fit rounded-full bg-card/70 px-3 py-1 text-xs font-extrabold">{labels.title}</span>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          disabled={finished}
          aria-pressed={playing}
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          className="clay lift flex size-9 items-center justify-center rounded-full bg-card text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
        >
          {playing && !finished ? <Pause className="size-4" aria-hidden /> : <Play className="size-4 translate-x-px" aria-hidden />}
        </button>
      </div>

      <svg viewBox="0 0 240 220" className="mx-auto w-full max-w-60 md:max-w-72" role="img" aria-label={labels.hint}>
        <defs>
          <radialGradient id="vinyl-body" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3b302b" />
            <stop offset="100%" stopColor="#201a17" />
          </radialGradient>
          <linearGradient id="vinyl-shine" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="45%" stopColor="#fff" stopOpacity="0" />
            <stop offset="55%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        {/* plinth shadow */}
        <ellipse cx="105" cy="206" rx="80" ry="8" fill="var(--clay-drop)" opacity="0.5" />
        <g
          style={{
            transformBox: "view-box",
            transformOrigin: "105px 115px",
            animation: "spin-record 3.6s linear infinite",
            animationPlayState: spinning ? "running" : "paused",
          }}
        >
          <circle cx="105" cy="115" r="95" fill="url(#vinyl-body)" />
          {GROOVES.map((r) => (
            <circle key={r} cx="105" cy="115" r={r} fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1" />
          ))}
          <circle cx="105" cy="115" r="36" fill="var(--mint)" />
          <circle cx="105" cy="115" r="36" fill="none" stroke="#3a2e28" strokeOpacity="0.15" strokeWidth="2" />
          <path d="M105 87a28 28 0 0 1 0 56" fill="var(--sun)" opacity="0.9" />
          <text x="105" y="104" textAnchor="middle" fontSize="11" fontWeight="800" fill="#3a2e28" lang="ko">
            오늘
          </text>
          <text x="105" y="136" textAnchor="middle" fontSize="8" fontWeight="700" fill="#3a2e28" opacity="0.7">
            SIDE A
          </text>
          <circle cx="105" cy="115" r="3.5" fill="#f3eadf" />
        </g>
        {/* fixed light reflection, does not rotate */}
        <circle cx="105" cy="115" r="95" fill="url(#vinyl-shine)" pointerEvents="none" />
        {/* tonearm */}
        <circle cx="215" cy="25" r="14" fill="var(--card)" stroke="#3a2e28" strokeOpacity="0.15" />
        <g
          style={{
            transformBox: "view-box",
            transformOrigin: "215px 25px",
            transform: `rotate(${armAngle}deg)`,
            transition: "transform 1.4s cubic-bezier(0.34, 1.3, 0.5, 1)",
          }}
        >
          <line x1="215" y1="25" x2="215" y2="160" stroke="#cbb9a6" strokeWidth="5" strokeLinecap="round" />
          <rect x="207" y="158" width="16" height="22" rx="4" fill="#3a2e28" />
          <rect x="210" y="174" width="10" height="5" rx="2" fill="var(--sun)" />
        </g>
        <circle cx="215" cy="25" r="5" fill="#3a2e28" />
      </svg>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline gap-1.5">
          <CountUp value={doneMinutes} className="text-3xl font-black" />
          <span className="text-sm font-bold text-foreground/70">/ {labels.of}</span>
          <span className="ml-auto rounded-full bg-card/70 px-2.5 py-0.5 text-xs font-extrabold tabular-nums">{labels.pct}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-card/70">
          <div className="h-full rounded-full bg-cocoa/80 transition-[width] duration-1000 ease-out" style={{ width: mounted ? `${pct}%` : "0%" }} />
        </div>
        <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <Equalizer active={spinning} />
          <span className="truncate">{finished ? labels.sideDone : labels.track ? `${labels.nowPlaying}: ${labels.track}` : labels.nowPlaying}</span>
        </p>
      </div>
    </section>
  );
}

function Equalizer({ active }: { active: boolean }) {
  return (
    <span className="flex h-3.5 shrink-0 items-end gap-0.5" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="w-1 rounded-full bg-cocoa"
          style={{
            height: active ? undefined : "30%",
            animation: active ? `eq-bounce 0.9s ease-in-out ${i * 0.15}s infinite alternate` : undefined,
          }}
        />
      ))}
    </span>
  );
}
