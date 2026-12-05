import type { LucideIcon } from "lucide-react";
import { Bell, BookOpen, CalendarCheck, ChartColumn, ClipboardCheck, GraduationCap, Headphones, Inbox, Languages, Layers, PenLine, Settings } from "lucide-react";

export type NavItem = { href: string; key: string; icon: LucideIcon };

// Grows as modules ship (see docs/06-implementation-plan.md).
export const navItems: NavItem[] = [
  { href: "/today", key: "today", icon: CalendarCheck },
  { href: "/vocabulary", key: "vocabulary", icon: Layers },
  { href: "/grammar", key: "grammar", icon: Languages },
  { href: "/reading", key: "reading", icon: BookOpen },
  { href: "/listening", key: "listening", icon: Headphones },
  { href: "/writing", key: "writing", icon: PenLine },
  { href: "/mock-tests", key: "mockTests", icon: ClipboardCheck },
  { href: "/ai", key: "ai", icon: Inbox },
  { href: "/progress", key: "progress", icon: ChartColumn },
  { href: "/gks", key: "gks", icon: GraduationCap },
  { href: "/notifications", key: "notifications", icon: Bell },
  { href: "/settings", key: "settings", icon: Settings },
];
