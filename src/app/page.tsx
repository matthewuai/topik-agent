import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function Home() {
  const t = await getTranslations();
  const cards = [
    { title: t("home.goalTitle"), body: t("home.goalBody") },
    { title: t("home.statusTitle"), body: t("home.statusBody") },
    { title: t("home.aiTitle"), body: t("home.aiBody") },
  ];
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title={t("app.name")} description={t("app.tagline")} actions={<Badge variant="secondary">한국어</Badge>} />
      <div className="grid gap-4">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardHeader>
              <CardTitle>{c.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">{c.body}</CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
