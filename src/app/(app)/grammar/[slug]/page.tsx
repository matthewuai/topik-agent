import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { McqQuestion, type McqPrompt } from "@/components/exercise/mcq-question";
import { AddGrammarCard } from "@/components/grammar/add-grammar-card";
import { StudyTimer } from "@/components/study/study-timer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { getGrammarLesson } from "@/server/services/content.service";
import { StartAiTask } from "@/components/ai/start-ai-task";
import { Badge } from "@/components/ui/badge";
import { findTask } from "@/server/services/today.service";

type Example = { ko?: string; vi?: string };
type AiBody = {
  usageNotes_vi?: string[];
  formRules?: { condition: string; form: string; example: string }[];
  examples?: Example[];
  contrastWith?: { pattern: string; difference_vi: string }[];
};

export default async function GrammarPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ task?: string }> }) {
  const [{ slug }, { task: taskParam }] = await Promise.all([params, searchParams]);
  const { db, user } = await requireOnboardedUser();
  const [lesson, task] = await Promise.all([getGrammarLesson(db, user.id, slug), findTask(db, user.id, taskParam)]);
  if (!lesson) notFound();
  const { point, exercises, learned, aiLessons } = lesson;
  const ai = aiLessons[0]?.body as AiBody | undefined;
  const t = await getTranslations("grammar");
  const rules = Object.entries((point.form_rules ?? {}) as Record<string, string>);
  const examples = (Array.isArray(point.examples) ? point.examples : []) as Example[];
  const errors = (Array.isArray(point.common_errors) ? point.common_errors : []) as { wrong?: string; right?: string; note_vi?: string }[];

  return (
    <>
      {task ? <StudyTimer skill="grammar" taskId={task.id} plannedMinutes={task.planned_minutes} /> : null}
      <PageHeader tone="blush" title={point.pattern} description={point.meaning_vi} actions={<AddGrammarCard grammarId={point.id} learned={learned} />} />
      <div className="flex flex-col gap-4">
        {rules.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{t("form")}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                {rules.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-sm text-muted-foreground">{t.has(`rule.${k}`) ? t(`rule.${k}`) : k}</dt>
                    <dd lang="ko">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        ) : null}
        {examples.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{t("examples")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {examples.map((e, i) => (
                <div key={i}>
                  <p lang="ko" className="text-lg">{e.ko}</p>
                  <p className="text-sm text-muted-foreground">{e.vi}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
        {errors.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{t("commonErrors")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {errors.map((e, i) => (
                <p key={i}>
                  <s lang="ko" className="text-destructive">{e.wrong}</s> → <span lang="ko">{e.right}</span> {e.note_vi ? `· ${e.note_vi}` : ""}
                </p>
              ))}
            </CardContent>
          </Card>
        ) : null}
        {ai ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t("aiExplanation")}</CardTitle>
              <Badge variant="outline">{t("aiGenerated")}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              {ai.formRules?.length ? (
                <ul className="flex flex-col gap-1">
                  {ai.formRules.map((r, i) => (
                    <li key={i}>
                      <span className="text-muted-foreground">{r.condition}:</span> <span lang="ko" className="font-medium">{r.form}</span> · <span lang="ko">{r.example}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {ai.usageNotes_vi?.map((n, i) => <p key={i}>{n}</p>)}
              {ai.examples?.map((e, i) => (
                <div key={i}>
                  <p lang="ko">{e.ko}</p>
                  <p className="text-muted-foreground">{e.vi}</p>
                </div>
              ))}
              {ai.contrastWith?.map((c, i) => (
                <p key={i}>
                  <span lang="ko" className="font-medium">{c.pattern}</span>: {c.difference_vi}
                </p>
              ))}
            </CardContent>
          </Card>
        ) : (
          <StartAiTask request={{ task: "grammar.explain", grammarId: point.id }} label={t("askAi")} />
        )}
        {exercises.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{t("practice")}</h2>
            {exercises.filter((e) => e.type === "mcq").map((e, i) => (
              <McqQuestion key={e.id} id={e.id} index={i} prompt={e.prompt as unknown as McqPrompt} />
            ))}
          </section>
        ) : null}
      </div>
    </>
  );
}
