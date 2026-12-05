import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/shell/app-nav";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/server/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireOnboardedUser();
  const t = await getTranslations();
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl gap-8 px-4 pb-20 md:pb-8">
      <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col gap-6 py-6 md:flex">
        <Link href="/today" className="text-lg font-semibold">
          {t("app.name")}
        </Link>
        <AppNav variant="sidebar" />
        <div className="mt-auto flex flex-col gap-2 text-sm text-muted-foreground">
          <span className="truncate">{profile.display_name}</span>
          {profile.role === "admin" ? (
            <Link href="/admin" className="hover:text-foreground">
              {t("nav.admin")}
            </Link>
          ) : null}
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="ghost" size="sm" className="px-0">
              {t("nav.signOut")}
            </Button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 py-6">{children}</main>
      <AppNav variant="bottom" />
    </div>
  );
}
