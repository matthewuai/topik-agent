"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Animates an integer from its previous value (0 on first paint) to `value`.
 * Screen readers get the final number at once; reduced-motion users skip the animation.
 */
export function CountUp({ value, duration = 900, className }: { value: number; duration?: number; className?: string }) {
  const reduce = useReducedMotion();
  // Always 0 on the first render so server and client markup match.
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const total = reduce ? 0 : duration;
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const p = total === 0 ? 1 : Math.min(1, (now - start) / total);
      const next = Math.round(origin + (value - origin) * easeOut(p));
      setShown(next);
      from.current = next;
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduce]);

  return (
    <span className={className}>
      <span aria-hidden className="tabular-nums">
        {shown.toLocaleString()}
      </span>
      <span className="sr-only">{value.toLocaleString()}</span>
    </span>
  );
}
