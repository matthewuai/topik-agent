import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/mascot";
import { AppNav } from "@/components/shell/app-nav";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/server/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireOnboardedUser();
  const t = await getTranslations();
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl gap-8 px-4 pb-28 md:pb-8">
      <aside className="sticky top-4 my-4 hidden h-[calc(100dvh-2rem)] w-56 shrink-0 flex-col gap-6 overflow-y-auto clay rounded-3xl bg-card/80 p-4 backdrop-blur-md md:flex">
        <Link href="/today" className="px-2">
          <Logo name={t("app.name")} />
        </Link>
        <AppNav variant="sidebar" />
        <div className="mt-auto flex flex-col gap-2 px-2 text-sm font-semibold text-muted-foreground">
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
      <main className="min-w-0 flex-1 py-6">
        <Link href="/today" className="mb-4 flex md:hidden">
          <Logo name={t("app.name")} />
        </Link>{children}</main>
      <AppNav variant="bottom" />
    </div>
  );
}
