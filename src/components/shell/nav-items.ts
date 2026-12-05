import type { LucideIcon } from "lucide-react";
import { BookOpen, CalendarCheck, Languages, Layers, Settings } from "lucide-react";

export type NavItem = { href: string; key: string; icon: LucideIcon };

// Grows as modules ship (see docs/06-implementation-plan.md).
export const navItems: NavItem[] = [
  { href: "/today", key: "today", icon: CalendarCheck },
  { href: "/vocabulary", key: "vocabulary", icon: Layers },
  { href: "/grammar", key: "grammar", icon: Languages },
  { href: "/reading", key: "reading", icon: BookOpen },
  { href: "/settings", key: "settings", icon: Settings },
];
