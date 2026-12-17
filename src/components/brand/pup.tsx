import { cn } from "@/lib/utils";

export type PupPose = "wag" | "sit" | "sniff" | "jump" | "sleep";

const FUR = "var(--pup-fur)";
const SHADE = "var(--pup-shade)";
const EYE_INK = "#2b211c";

/**
 * "Bam" (밤, chestnut): the study-buddy puppy. An original flat silhouette in
 * the cozy palette, with a butter bandana carrying the 한 tag. One articulated
 * rig (body, legs, tail, head) drives the standing poses; "sit" and "sleep"
 * have their own shapes. Pure SVG + CSS animation, so it renders in server
 * components; motion is muted by the global prefers-reduced-motion rule.
 */
export function Pup({ pose = "wag", className, label }: { pose?: PupPose; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 140 110"
      className={cn("pup shrink-0 overflow-visible", className)}
      data-pose={pose}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse cx="72" cy="103" rx={pose === "sleep" ? 50 : 40} ry="4" fill="#3a2e28" opacity={pose === "jump" ? 0.06 : 0.1} />
      {pose === "sit" ? <Sitting /> : pose === "sleep" ? <Sleeping /> : <Standing pose={pose} />}
    </svg>
  );
}

function Eyes({ cx, cy, look = 2 }: { cx: number; cy: number; look?: number }) {
  return (
    <g className="pup-eyes" style={{ transformOrigin: `${cx + 6}px ${cy}px` }}>
      <circle cx={cx} cy={cy} r="6.5" fill="#fffaf3" />
      <circle cx={cx + look} cy={cy + 0.5} r="3.4" fill={EYE_INK} />
      <circle cx={cx + 12} cy={cy - 1} r="5" fill="#fffaf3" />
      <circle cx={cx + 12 + look * 0.8} cy={cy - 0.5} r="2.7" fill={EYE_INK} />
    </g>
  );
}

function Bandana({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path d="M-11 -6 Q0 -1 11 -6 L3 11 Q0 14 -3 11 Z" fill="var(--sun)" />
      <text x="0" y="5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#3a2e28">
        한
      </text>
    </g>
  );
}

/** Head facing right; origin at the neck so poses can tilt it. */
function Head({ sleepy = false }: { sleepy?: boolean }) {
  return (
    <g>
      {/* far ear */}
      <path d="M2 -20 q10 -10 16 -2 q-2 8 -8 10 Z" fill={SHADE} />
      <circle cx="4" cy="-8" r="19" fill={FUR} />
      {/* muzzle */}
      <ellipse cx="20" cy="0" rx="12" ry="9" fill={FUR} />
      <ellipse cx="30" cy="-3" rx="4.2" ry="3.2" fill={EYE_INK} />
      <ellipse cx="13" cy="4" rx="4.5" ry="2.6" fill="var(--blush)" opacity="0.85" />
      {sleepy ? (
        <g fill="none" stroke="#fffaf3" strokeWidth="2.2" strokeLinecap="round">
          <path d="M-4 -10 q4 3 8 0" />
          <path d="M9 -11 q3 2.5 6 0" />
        </g>
      ) : (
        <Eyes cx={-2} cy={-11} />
      )}
      {/* near floppy ear */}
      <path d="M-12 -22 q-10 4 -9 20 q2 8 9 4 q3 -12 6 -22 Z" fill={SHADE} />
    </g>
  );
}

function Leg({ x, angle = 0, long = 26 }: { x: number; angle?: number; long?: number }) {
  return (
    <g transform={`rotate(${angle} ${x + 5} 66)`}>
      <rect x={x} y="62" width="10" height={long} rx="5" fill={FUR} />
      <ellipse cx={x + 6} cy={62 + long - 2} rx="7" ry="4" fill={FUR} />
    </g>
  );
}

function Standing({ pose }: { pose: "wag" | "sniff" | "jump" }) {
  const jump = pose === "jump";
  const sniff = pose === "sniff";
  return (
    <g className={jump ? "pup-hop" : undefined} transform={jump ? "rotate(-10 70 70)" : undefined}>
      {/* tail */}
      <g className="pup-tail" style={{ transformOrigin: "36px 58px" }}>
        <path d="M36 58 Q24 50 22 34" fill="none" stroke={FUR} strokeWidth="8" strokeLinecap="round" />
      </g>
      {/* far legs */}
      <g opacity="0.85">
        <Leg x={42} angle={jump ? 35 : sniff ? 6 : -6} />
        <Leg x={80} angle={jump ? -40 : sniff ? -4 : 6} />
      </g>
      <ellipse cx="64" cy="60" rx="32" ry="19" fill={FUR} />
      <ellipse cx="88" cy={sniff ? 58 : 50} rx="11" ry="14" transform={`rotate(${sniff ? -50 : 30} 88 ${sniff ? 58 : 50})`} fill={FUR} />
      <Leg x={36} angle={jump ? 25 : 0} />
      <Leg x={86} angle={jump ? -30 : 0} long={sniff ? 24 : 26} />
      <g transform={sniff ? "translate(96 62) rotate(28)" : "translate(96 44)"}>
        <Head />
      </g>
      <Bandana x={sniff ? 88 : 86} y={sniff ? 58 : 56} rotate={sniff ? -10 : -22} />
    </g>
  );
}

function Sitting() {
  return (
    <g>
      <g className="pup-tail" style={{ transformOrigin: "44px 92px" }}>
        <path d="M44 92 Q26 94 22 80" fill="none" stroke={FUR} strokeWidth="8" strokeLinecap="round" />
      </g>
      <circle cx="56" cy="80" r="20" fill={FUR} />
      <path d="M50 84 Q52 50 78 46 Q92 52 88 82 Q86 98 66 98 Z" fill={FUR} />
      <rect x="68" y="64" width="10" height="34" rx="5" fill={SHADE} />
      <rect x="78" y="64" width="10" height="34" rx="5" fill={FUR} />
      <ellipse cx="48" cy="99" rx="10" ry="4.5" fill={FUR} />
      <ellipse cx="85" cy="99" rx="7" ry="4" fill={FUR} />
      <g className="pup-tilt" style={{ transformOrigin: "82px 44px" }}>
        <g transform="translate(82 36)">
          <Head />
        </g>
      </g>
      <Bandana x={80} y={56} rotate={-8} />
    </g>
  );
}

function Sleeping() {
  return (
    <g>
      <g className="pup-breathe" style={{ transformOrigin: "70px 100px" }}>
        <path d="M30 98 Q14 98 20 86 Q30 76 44 80" fill="none" stroke={FUR} strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="66" cy="84" rx="40" ry="18" fill={FUR} />
        <ellipse cx="100" cy="98" rx="14" ry="5" fill={FUR} />
        <g transform="translate(96 82) rotate(8) scale(0.92)">
          <Head sleepy />
        </g>
      </g>
      <g fill="#3a2e28" fontWeight="900" opacity="0.55">
        <text className="pup-z" x="112" y="56" fontSize="11">
          z
        </text>
        <text className="pup-z pup-z-2" x="122" y="44" fontSize="14">
          Z
        </text>
      </g>
    </g>
  );
}
