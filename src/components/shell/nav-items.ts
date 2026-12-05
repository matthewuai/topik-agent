import type { LucideIcon } from "lucide-react";
import { CalendarCheck, Settings } from "lucide-react";

export type NavItem = { href: string; key: string; icon: LucideIcon };

// Grows as modules ship (see docs/06-implementation-plan.md).
export const navItems: NavItem[] = [
  { href: "/today", key: "today", icon: CalendarCheck },
  { href: "/settings", key: "settings", icon: Settings },
];
