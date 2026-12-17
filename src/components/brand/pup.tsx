import { cn } from "@/lib/utils";

export type PupPose = "wag" | "sniff" | "jump" | "run" | "sleep";

const FUR = "var(--pup-fur)";
const EYE_INK = "#1b1513";
const WHITE = "#fffaf3";

/**
 * "Bam" (밤), the study-buddy puppy: an original flat-silhouette dog in the
 * spirit of minimalist brand mascots (solid warm-black shape, big white eyes,
 * long stick legs, thin flick tail). Bam's own marks: one perky ear and one
 * folded ear, plus a butter collar with a 한 tag. One rig drives every pose;
 * CSS keyframes (`pup-*` in globals.css) animate it and are muted by the
 * global prefers-reduced-motion rule. Pure SVG, so it renders in server components.
 */
export function Pup({ pose = "wag", className, label }: { pose?: PupPose; className?: string; label?: string }) {
  return (
    <svg
      viewBox="6 -16 150 126"
      className={cn("pup shrink-0 overflow-visible", className)}
      data-pose={pose}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse className="pup-shadow" cx="70" cy="102" rx={pose === "sleep" ? 46 : pose === "run" ? 40 : 30} ry="3.5" fill="var(--blush)" />
      {pose === "sleep" ? <Sleeping /> : <Rig pose={pose} />}
    </svg>
  );
}

/** Bam's head alone: the logo mark. */
export function PupFace({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="-21 -39 54 54"
      className={cn("pup shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <circle cx="6" cy="-12" r="27" fill="var(--sun)" />
      <g transform="scale(0.8)">
        <Head look={1.2} />
      </g>
    </svg>
  );
}

/** Head facing right, drawn around its own origin (the neck joint). */
function Head({ sleepy = false, look = 1.6 }: { sleepy?: boolean; look?: number }) {
  return (
    <g>
      {/* skull + muzzle as one flat shape */}
      <path d="M-14 -4 Q-16 -24 2 -26 Q16 -27 18 -14 Q19 -10 24 -8 Q30 -6 29 1 Q28 8 20 8 L-2 9 Q-14 9 -14 -4 Z" fill={FUR} />
      {/* perky ear (back) and folded ear (front) */}
      <path d="M-6 -22 L-10 -38 Q-4 -36 4 -24 Z" fill={FUR} />
      <path d="M6 -25 Q14 -34 20 -28 Q18 -22 12 -20 Z" fill={FUR} />
      {sleepy ? (
        <g fill="none" stroke={WHITE} strokeWidth="2" strokeLinecap="round">
          <path d="M-3 -12 q3.5 3 7 0" />
          <path d="M9 -13 q3 2.5 6 0" />
        </g>
      ) : (
        <g className="pup-eyes" style={{ transformOrigin: "6px -13px" }}>
          <circle cx="0" cy="-13" r="6" fill={WHITE} />
          <circle cx="12.5" cy="-14" r="5.2" fill={WHITE} />
          <g className="pup-pupils">
            <circle cx={look} cy={-14} r="2.9" fill={EYE_INK} />
            <circle cx={12.5 + look} cy={-15} r="2.6" fill={EYE_INK} />
          </g>
        </g>
      )}
    </g>
  );
}

type LegSpec = { x: number; angle: number; cls: string };
type RigPose = Exclude<PupPose, "sleep">;

const RIG: Record<RigPose, { legs: LegSpec[]; body: string; head: string; tail: number }> = {
  wag: {
    legs: [
      { x: 50, angle: 4, cls: "a" },
      { x: 44, angle: -4, cls: "b" },
      { x: 86, angle: -3, cls: "b" },
      { x: 80, angle: 4, cls: "a" },
    ],
    body: "",
    head: "translate(96 42) scale(1.2)",
    tail: 0,
  },
  sniff: {
    legs: [
      { x: 50, angle: 6, cls: "a" },
      { x: 44, angle: -2, cls: "b" },
      { x: 86, angle: -10, cls: "b" },
      { x: 80, angle: 2, cls: "a" },
    ],
    body: "rotate(8 70 64)",
    head: "translate(104 70) rotate(28) scale(1.2)",
    tail: -10,
  },
  jump: {
    legs: [
      { x: 50, angle: 38, cls: "a" },
      { x: 44, angle: 28, cls: "b" },
      { x: 86, angle: -48, cls: "b" },
      { x: 80, angle: -36, cls: "a" },
    ],
    body: "rotate(-14 70 64)",
    head: "translate(96 42) rotate(-6) scale(1.2)",
    tail: 10,
  },
  run: {
    legs: [
      { x: 50, angle: 62, cls: "a" },
      { x: 44, angle: 48, cls: "b" },
      { x: 86, angle: -62, cls: "b" },
      { x: 80, angle: -48, cls: "a" },
    ],
    body: "translate(0 6) rotate(-4 70 64)",
    head: "translate(98 46) rotate(4) scale(1.2)",
    tail: 50,
  },
};

function Leg({ x, angle, cls }: LegSpec) {
  return (
    <g transform={`rotate(${angle} ${x + 4} 66)`}>
      <g className={`pup-leg pup-leg-${cls}`} style={{ transformOrigin: `${x + 4}px 66px` }}>
        <rect x={x} y="62" width="8" height="35" rx="4" fill={FUR} />
        <ellipse cx={x + 5} cy="96.5" rx="5.5" ry="3.2" fill={FUR} />
      </g>
    </g>
  );
}

function Rig({ pose }: { pose: RigPose }) {
  const spec = RIG[pose];
  return (
    <g className="pup-body">
      <g transform={spec.body}>
        {/* tail: thin flick, wagging from its root */}
        <g transform={`rotate(${spec.tail} 44 56)`}>
          <g className="pup-tail" style={{ transformOrigin: "44px 56px" }}>
            <path d="M44 56 Q32 52 30 40 Q29 34 24 32" fill="none" stroke={FUR} strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>
        {spec.legs.map((leg) => (
          <Leg key={leg.x} {...leg} />
        ))}
        {/* chunky body */}
        <path d="M42 56 Q42 42 58 42 L82 41 Q98 41 99 55 Q100 72 86 72 L54 72 Q42 72 42 56 Z" fill={FUR} />
        {/* neck */}
        <path d={pose === "sniff" ? "M80 46 Q98 44 106 62 L98 72 Q88 64 82 62 Z" : "M80 48 Q86 30 98 32 L106 50 Q96 58 84 58 Z"} fill={FUR} />
        <g transform={spec.head}>
          <g className="pup-head" style={{ transformOrigin: "0px 0px" }}>
            <Head look={pose === "sniff" ? 0.5 : pose === "jump" ? 2.2 : 1.6} />
          </g>
        </g>
        {/* collar + 한 tag */}
        <g transform={pose === "sniff" ? "translate(96 66)" : "translate(95 60)"}>
          <circle cx="0" cy="0" r="4.6" fill="var(--sun)" />
          <text x="0" y="2.1" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#3a2e28">
            한
          </text>
        </g>
      </g>
    </g>
  );
}

function Sleeping() {
  return (
    <g>
      <g className="pup-breathe" style={{ transformOrigin: "70px 100px" }}>
        <path d="M30 96 Q16 96 22 84 Q28 76 40 80" fill="none" stroke={FUR} strokeWidth="5" strokeLinecap="round" />
        <path d="M34 90 Q34 72 56 72 L86 72 Q102 74 102 88 Q102 100 88 100 L46 100 Q34 100 34 90 Z" fill={FUR} />
        <rect x="90" y="93" width="34" height="7" rx="3.5" fill={FUR} />
        <g transform="translate(100 86) rotate(4) scale(1.1)">
          <Head sleepy />
        </g>
      </g>
      <g fill="var(--foreground)" fontWeight="900" opacity="0.5">
        <text className="pup-z" x="128" y="58" fontSize="11">
          z
        </text>
        <text className="pup-z pup-z-2" x="138" y="44" fontSize="14">
          Z
        </text>
      </g>
    </g>
  );
}
