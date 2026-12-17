import { cn } from "@/lib/utils";

type Mood = "happy" | "calm";

/**
 * "Tteok", the app mascot: a mint rice-cake blob with a yellow 한 tag.
 * Pure SVG so it works in server components and scales to any size.
 */
export function Mascot({ className, mood = "happy", label }: { className?: string; mood?: Mood; label?: string }) {
  return (
    <svg
      viewBox="0 0 120 110"
      className={cn("shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path
        d="M14 66C10 38 32 18 60 18s52 16 48 46c-3 26-24 38-50 38S17 92 14 66Z"
        fill="var(--mint)"
      />
      <ellipse cx="46" cy="58" rx="4.5" ry="6" fill="#3a2e28" />
      <ellipse cx="72" cy="58" rx="4.5" ry="6" fill="#3a2e28" />
      <ellipse cx="36" cy="72" rx="7" ry="4" fill="var(--blush)" />
      <ellipse cx="82" cy="72" rx="7" ry="4" fill="var(--blush)" />
      {mood === "happy" ? (
        <path d="M53 72q6 6 12 0" fill="none" stroke="#3a2e28" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M54 73h10" fill="none" stroke="#3a2e28" strokeWidth="3" strokeLinecap="round" />
      )}
      <g transform="rotate(12 92 16)">
        <rect x="76" y="2" width="32" height="26" rx="10" fill="var(--sun)" />
        <text x="92" y="21" textAnchor="middle" fontSize="15" fontWeight="700" fill="#3a2e28">
          한
        </text>
      </g>
    </svg>
  );
}

/** Small logo mark + wordmark used in the app shell. */
export function Logo({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-lg font-black", className)}>
      <Mascot className="size-9" />
      {name}
    </span>
  );
}
