"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutGroup, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

/** Main navigation. The active pill is a shared-layout element, so it glides between tabs. */
export function AppNav({ variant }: { variant: "sidebar" | "bottom" }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  return (
    <LayoutGroup id={`nav-${variant}`}>
      <nav
        aria-label={t("label")}
        className={cn(
          variant === "sidebar"
            ? "hidden flex-col gap-1 md:flex"
            : "clay fixed inset-x-3 bottom-3 z-20 flex gap-1 overflow-x-auto rounded-full bg-card/90 p-1.5 backdrop-blur-md md:hidden",
        )}
      >
        {navItems.map(({ href, key, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-full text-sm font-bold transition-colors duration-300",
                variant === "sidebar" ? "px-4 py-2.5" : "shrink-0 flex-col gap-0.5 px-3 py-1.5 text-[11px]",
                active ? "text-primary-foreground" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_18px_-10px_var(--clay-drop)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  aria-hidden
                />
              ) : null}
              <Icon className="relative size-4 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" aria-hidden />
              <span className="relative">{t(key)}</span>
            </Link>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
