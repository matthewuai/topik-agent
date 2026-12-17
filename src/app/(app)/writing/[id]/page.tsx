import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { getWritingResult } from "@/server/services/writing.service";

type Part = { score: number; max: number; comment_vi: string };
type Rubric = { content: Part; structure: Part; language: Part; styleIssues_vi?: string[] };
type Correction = { original: string; corrected: string; type: string; reason_vi: string };

export default async function WritingResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db, user } = await requireOnboardedUser();
  const data = await getWritingResult(db, user.id, id);
  if (!data) notFound();
  const { submission: s, feedback: fb } = data;
  const t = await getTranslations("writing");
  const prompt = (s.prompt_snapshot as { text?: string }).text ?? "";

  return (
    <>
      <PageHeader tone="sun" title={t(`types.${s.question_type}`)} description={t("count", { count: s.char_count })} />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("prompt")}</CardTitle>
          </CardHeader>
          <CardContent lang="ko" className="whitespace-pre-line">{prompt}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("yourAnswer")}</CardTitle>
          </CardHeader>
          <CardContent lang="ko" className="whitespace-pre-line">{s.text_ko}</CardContent>
        </Card>
        {!fb ? (
          <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed p-6">
            <p>{t("waitingLong")}</p>
            {s.agent_run_id ? (
              <Button asChild>
                <Link href={`/ai/${s.agent_run_id}`}>{t("gradeNow")}</Link>
              </Button>
            ) : null}
          </div>
        ) : (
          <FeedbackView rubric={fb.rubric as unknown as Rubric} corrections={fb.corrections as unknown as Correction[]} score={Number(fb.score)} max={Number(fb.max_score)} model={fb.model_answer} confidence={fb.confidence} t={t} />
        )}
      </div>
    </>
  );
}

function FeedbackView({
  rubric,
  corrections,
  score,
  max,
  model,
  confidence,
  t,
}: {
  rubric: Rubric;
  corrections: Correction[];
  score: number;
  max: number;
  model: string | null;
  confidence: number | null;
  t: Awaited<ReturnType<typeof getTranslations<"writing">>>;
}) {
  const parts = [
    ["content", rubric.content],
    ["structure", rubric.structure],
    ["language", rubric.language],
  ] as const;
  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t("score", { score, max })}</CardTitle>
          <Badge variant="outline">{t("aiEstimate", { pct: Math.round((confidence ?? 0) * 100) })}</Badge>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {parts.map(([k, p]) => (
            <div key={k} className="rounded-2xl bg-card p-4">
              <p className="text-sm text-muted-foreground">{t(`rubric.${k}`)}</p>
              <p className="text-lg font-semibold">
                {p.score}/{p.max}
              </p>
              <p className="text-sm">{p.comment_vi}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      {corrections.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("corrections")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2 text-sm">
              {corrections.map((c, i) => (
                <li key={i}>
                  <s lang="ko" className="text-destructive">{c.original}</s> → <span lang="ko" className="font-medium text-green-700">{c.corrected}</span>
                  <span className="text-muted-foreground"> · {c.reason_vi}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      {rubric.styleIssues_vi?.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("style")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 text-sm">
              {rubric.styleIssues_vi.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      {model ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("modelAnswer")}</CardTitle>
          </CardHeader>
          <CardContent lang="ko" className="whitespace-pre-line">{model}</CardContent>
        </Card>
      ) : null}
    </>
  );
}
