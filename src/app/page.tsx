import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowDot } from "@/components/brand/arrow-dot";
import { Logo } from "@/components/brand/mascot";
import { Pup } from "@/components/brand/pup";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasPublicEnv } from "@/lib/env";
import { currentUserId } from "@/lib/supabase/claims";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  if (hasPublicEnv()) {
    const db = await createClient();
    const user = await currentUserId(db);
    if (user) redirect("/today");
  }
  const t = await getTranslations();
  const cards = [
    { title: t("home.goalTitle"), body: t("home.goalBody") },
    { title: t("home.aiTitle"), body: t("home.aiBody") },
  ];
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
      <Logo name={t("app.name")} />
      <section className="flex flex-col-reverse items-start gap-6 clay rounded-3xl bg-card p-8 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col items-start gap-4">
          <h1 className="text-4xl leading-tight font-black">{t("app.tagline")}</h1>
          <Button asChild size="lg">
            <Link href="/login">
              {t("home.start")}
              <ArrowDot />
            </Link>
          </Button>
        </div>
        <Pup className="h-32 w-40 sm:h-44 sm:w-56" pose="wag" />
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c, i) => (
          <Card key={c.title} className={i === 0 ? "border-0 bg-sun" : "border-0 bg-mint"}>
            <CardHeader>
              <CardTitle className="text-lg font-extrabold">{c.title}</CardTitle>
            </CardHeader>
            <CardContent className="font-semibold">{c.body}</CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
