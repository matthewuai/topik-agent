import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StartTestButton } from "@/components/exam/start-test-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { listAttempts, listPublishedTests, parseSections } from "@/server/services/mock.service";

export default async function MockTestsPage() {
  const { db, user } = await requireOnboardedUser();
  const [tests, attempts] = await Promise.all([listPublishedTests(db), listAttempts(db, user.id)]);
  const t = await getTranslations("exam");
  const format = await getFormatter();
  return (
    <>
      <PageHeader tone="blush" ko="모의고사" title={t("title")} description={t("description")} />
      {tests.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {tests.map((m) => {
            const minutes = parseSections(m.sections).reduce((a, s) => a + s.minutes, 0);
            return (
              <Card key={m.id}>
                <CardHeader>
                  <CardTitle className="text-base">{m.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge>{m.format.toUpperCase()}</Badge>
                    <Badge variant="secondary">{t("minutes", { n: minutes })}</Badge>
                    {m.origin === "official" ? <Badge variant="outline">{t("official")}</Badge> : null}
                  </div>
                  <StartTestButton testId={m.id} label={t("start")} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <h2 className="mb-2 text-lg font-semibold">{t("myAttempts")}</h2>
      {attempts.length === 0 ? (
        <EmptyState title={t("noAttempts")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden clay rounded-3xl bg-card">
          {attempts.map((a) => (
            <li key={a.id}>
              <Link
                href={a.status === "in_progress" ? `/mock-tests/attempt/${a.id}` : `/mock-tests/result/${a.id}`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-accent"
              >
                <span className="flex-1">{(a.mock_tests as { title: string } | null)?.title}</span>
                <span className="text-xs text-muted-foreground">{format.dateTime(new Date(a.started_at), { dateStyle: "short", timeStyle: "short" })}</span>
                <Badge variant={a.status === "graded" ? "default" : "outline"}>
                  {a.score_total != null ? String(a.score_total) : t(`status.${a.status}`)}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
