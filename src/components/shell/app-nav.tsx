"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

export function AppNav({ variant }: { variant: "sidebar" | "bottom" }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  return (
    <nav
      aria-label={t("label")}
      className={cn(
        variant === "sidebar"
          ? "hidden flex-col gap-1 md:flex"
          : "fixed inset-x-3 bottom-3 z-20 flex gap-1 overflow-x-auto rounded-full border border-border/60 bg-card/95 p-1.5 shadow-lg shadow-black/5 backdrop-blur md:hidden",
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
              "flex items-center gap-2.5 rounded-full text-sm font-bold transition-colors",
              variant === "sidebar" ? "px-4 py-2.5" : "shrink-0 flex-col gap-0.5 px-3 py-1.5 text-[11px]",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
