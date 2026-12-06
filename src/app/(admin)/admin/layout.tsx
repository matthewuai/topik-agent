import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/server/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const t = await getTranslations("admin");
  const links = [
    ["/admin/audio", t("audio")],
    ["/admin/exercises", t("exercises")],
    ["/admin/mock-tests", t("mockTests")],
    ["/admin/gks", t("gks")],
    ["/admin/setup", t("setup.title")],
  ] as const;
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <nav className="mb-6 flex flex-wrap items-center gap-4 border-b pb-3 text-sm">
        <Link href="/today" className="font-semibold">← {t("back")}</Link>
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="text-muted-foreground hover:text-foreground">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
