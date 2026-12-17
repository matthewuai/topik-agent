"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Soft enter for each page on client-side navigation (used by the (app) template):
 * fade + rise, spring-eased (no filter: it would trap position:fixed children), so tab switches morph instead of blinking.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 30, mass: 0.8 }}
    >
      {children}
    </motion.div>
  );
}

/** Staggered pop-in for bento tiles. */
export function BentoItem({ children, index = 0, className }: { children: React.ReactNode; index?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 26, delay: 0.04 * index }}
    >
      {children}
    </motion.div>
  );
}
