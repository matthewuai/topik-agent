import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StartAiTask } from "@/components/ai/start-ai-task";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { listInbox } from "@/server/services/ai-jobs.service";

export default async function AiInboxPage() {
  const { db, user } = await requireOnboardedUser();
  const { pending, recent } = await listInbox(db, user.id);
  const t = await getTranslations("ai");
  const format = await getFormatter();
  const label = (agent: string, task: string) => (t.has(`tasks.${agent}.${task}`) ? t(`tasks.${agent}.${task}`) : `${agent}.${task}`);

  return (
    <>
      <PageHeader tone="sky" ko="도우미" title={t("title")} description={t("description")} />
      <section className="mb-8 flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t("pending")}</h2>
        {pending.length === 0 ? (
          <EmptyState title={t("noPending")} />
        ) : (
          <ul className="flex flex-col gap-2">
            {pending.map((r) => (
              <li key={r.id}>
                <Link href={`/ai/${r.id}`} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 hover:bg-accent">
                  <span className="flex-1 font-medium">{label(r.agent, r.task)}</span>
                  <span className="text-xs text-muted-foreground">{format.relativeTime(new Date(r.created_at))}</span>
                  <Badge>{t("status.awaiting_manual")}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("tasks.vocabulary.enrich")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
            {t("actions.vocab")}
            <StartAiTask request={{ task: "vocabulary.enrich" }} label={t("start")} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("tasks.reading.generate")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
            {t("actions.reading")}
            <StartAiTask request={{ task: "reading.generate", questionCount: 3 }} label={t("start")} withTopic />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("tasks.planner.adjust_week")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
            {t("actions.planner")}
            <StartAiTask request={{ task: "planner.adjust_week" }} label={t("start")} />
          </CardContent>
        </Card>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t("history")}</h2>
        {recent.length === 0 ? (
          <EmptyState title={t("noHistory")} />
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 font-normal">{t("col.task")}</th>
                <th className="py-1 font-normal">{t("col.status")}</th>
                <th className="py-1 font-normal">{t("col.prompt")}</th>
                <th className="py-1 text-right font-normal">{t("col.cost")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="py-2">{label(r.agent, r.task)}</td>
                  <td className="py-2">
                    <Badge variant={r.status === "succeeded" ? "secondary" : "destructive"}>{t(`status.${r.status}`)}</Badge>
                  </td>
                  <td className="py-2 font-mono text-xs text-muted-foreground">{r.prompt_version}</td>
                  <td className="py-2 text-right tabular-nums">{format.number(Number(r.cost_usd), { style: "currency", currency: "USD" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
