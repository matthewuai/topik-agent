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
          : "fixed inset-x-0 bottom-0 z-20 flex gap-1 overflow-x-auto border-t bg-background/95 px-1 py-1 backdrop-blur md:hidden",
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
              "flex items-center gap-2 rounded-md text-sm transition-colors",
              variant === "sidebar" ? "px-3 py-2" : "shrink-0 flex-col gap-0.5 px-2 py-1 text-[11px]",
              active ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground",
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
