import { CheckCircle2, Circle, ExternalLink, Trash2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { daysBetween, studyDate } from "@/lib/dates";
import { requireOnboardedUser } from "@/server/auth";
import { gksOverview } from "@/server/services/gks.service";
import { addFactAction, addItemAction, deleteItemAction, toggleItemAction } from "./actions";

export default async function GksPage() {
  const { db, user, profile } = await requireOnboardedUser();
  const today = studyDate(new Date(), profile.timezone);
  const { facts, upcoming, checklist, inChecklist } = await gksOverview(db, user.id, today);
  const t = await getTranslations("gks");
  const done = checklist.filter((c) => c.done_at).length;
  return (
    <>
      <PageHeader tone="mint" ko="장학금" title={t("title")} description={t("description")} />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("timeline")}</h2>
          {facts.length === 0 ? (
            <EmptyState title={t("noFacts")} description={t("noFactsBody")} />
          ) : (
            <ol className="flex flex-col gap-3">
              {facts.map((f) => (
                <li key={f.id}>
                  <Card className="gap-2 py-4">
                    <CardContent className="flex flex-col gap-2 px-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{t(`kinds.${f.kind}`)}</Badge>
                        {f.fact_date ? (
                          <span className="text-sm tabular-nums">
                            {f.fact_date}
                            {f.fact_date >= today ? ` · ${t("inDays", { n: daysBetween(today, f.fact_date) })}` : ""}
                          </span>
                        ) : null}
                        <span className="text-xs text-muted-foreground">{f.intake}</span>
                      </div>
                      <p className="font-medium">{f.title_vi}</p>
                      {f.body_vi ? <p className="whitespace-pre-line text-sm text-muted-foreground">{f.body_vi}</p> : null}
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <a href={f.source_url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline">
                          {t("source")} <ExternalLink className="size-3" aria-hidden />
                        </a>
                        {f.verified_at ? <span className="text-muted-foreground">{t("verified", { date: f.verified_at.slice(0, 10) })}</span> : null}
                        {!inChecklist.has(f.id) ? (
                          <form action={addFactAction}>
                            <input type="hidden" name="factId" value={f.id} />
                            <Button type="submit" size="sm" variant="ghost" className="h-7">{t("addToChecklist")}</Button>
                          </form>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="flex flex-col gap-4">
          {upcoming[0] ? (
            <Card className="py-4">
              <CardContent className="flex flex-col gap-1 px-4">
                <span className="text-xs text-muted-foreground">{t("nextDeadline")}</span>
                <span className="text-3xl font-semibold tabular-nums">{t("inDays", { n: daysBetween(today, upcoming[0].fact_date ?? today) })}</span>
                <span className="text-sm">{upcoming[0].title_vi}</span>
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader><CardTitle className="text-base">{t("checklist", { done, total: checklist.length })}</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              {checklist.length === 0 ? <p className="text-sm text-muted-foreground">{t("checklistEmpty")}</p> : null}
              <ul className="flex flex-col gap-1">
                {checklist.map((c) => (
                  <li key={c.id} className="flex items-center gap-2">
                    <form action={toggleItemAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="done" value={c.done_at ? "0" : "1"} />
                      <Button type="submit" size="icon" variant="ghost" className="size-8" aria-label={c.done_at ? t("markUndone") : t("markDone")}>
                        {c.done_at ? <CheckCircle2 className="text-primary" /> : <Circle />}
                      </Button>
                    </form>
                    <span className={`flex-1 text-sm ${c.done_at ? "text-muted-foreground line-through" : ""}`}>{c.title}</span>
                    <form action={deleteItemAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <Button type="submit" size="icon" variant="ghost" className="size-8" aria-label={t("remove")}><Trash2 /></Button>
                    </form>
                  </li>
                ))}
              </ul>
              <form action={addItemAction} className="flex gap-2">
                <Input name="title" required maxLength={200} placeholder={t("newItem")} aria-label={t("newItem")} />
                <Button type="submit" variant="outline">{t("add")}</Button>
              </form>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
        </section>
      </div>
    </>
  );
}
