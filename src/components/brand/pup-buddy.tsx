"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Pup, type PupPose } from "./pup";

/** Short Korean cheers Bam says when petted (learning content stays Korean). */
const CHEERS = ["멍멍!", "화이팅!", "잘했어!", "조금만 더!", "같이 공부하자!", "최고야!"] as const;

/**
 * Bam as an interactive study buddy: shows the pose that matches the day,
 * and a tap makes the pup hop and say a cheer for a moment.
 */
export function PupBuddy({ pose, label, className }: { pose: PupPose; label: string; className?: string }) {
  const [cheer, setCheer] = useState<{ text: string; n: number } | null>(null);
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function pet() {
    const n = count.current;
    count.current += 1;
    setCheer({ text: CHEERS[n % CHEERS.length] ?? CHEERS[0], n });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCheer(null), 1600);
  }

  return (
    <button
      type="button"
      onClick={pet}
      aria-label={label}
      className={cn("relative shrink-0 cursor-pointer rounded-3xl outline-offset-4 transition-transform active:scale-95", className)}
    >
      <AnimatePresence>
        {cheer ? (
          <motion.span
            key={cheer.n}
            lang="ko"
            initial={{ opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="clay absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-card px-3 py-1 text-xs font-extrabold whitespace-nowrap"
            aria-live="polite"
          >
            {cheer.text}
          </motion.span>
        ) : null}
      </AnimatePresence>
      <Pup pose={cheer ? "jump" : pose} className="size-full" />
    </button>
  );
}
