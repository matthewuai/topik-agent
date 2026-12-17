import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOnboardedUser } from "@/server/auth";
import { getAttemptView } from "@/server/services/mock.service";

type Analysis = {
  summary_vi: string;
  strengths_vi: string[];
  weaknesses: { questionType: string; accuracy: number; advice_vi: string }[];
  timeManagement_vi: string;
  nextFocus: { skill: string; minutesPerDay: number }[];
};

export default async function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();
  const { db, user } = await requireOnboardedUser();
  const view = await getAttemptView(db, user.id, attemptId);
  if (!view) notFound();
  const { attempt, test, items, answers } = view;
  const t = await getTranslations("exam");
  const tl = await getTranslations("profileForm.level");
  const ans = new Map(answers.map((a) => [a.item_id, a]));
  const sections = (["listening", "reading", "writing"] as const).filter((s) => items.some((i) => i.section === s));
  const score = { listening: attempt.score_listening, reading: attempt.score_reading, writing: attempt.score_writing };
  const max = (s: string) => items.filter((i) => i.section === s).reduce((a, i) => a + Number(i.points), 0);
  const analysis = attempt.analysis as Analysis | null;

  return (
    <>
      <PageHeader tone="blush" ko="결과" title={test.title} description={t(`status.${attempt.status}`)} />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              {attempt.score_total != null ? t("total", { score: attempt.score_total, max: test.format === "ibt" ? 600 : 300 }) : t("totalPending")}
            </CardTitle>
            {attempt.estimated_level ? <Badge>{tl(attempt.estimated_level)}</Badge> : null}
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {sections.map((s) => (
              <div key={s} className="rounded-2xl bg-card p-4">
                <p className="text-sm text-muted-foreground">{t(`section.${s}`)}</p>
                <p className="text-lg font-semibold">{score[s] != null ? `${score[s]}/${max(s)}` : t("pending")}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">{t("scaledNote")}</p>
        {attempt.status === "submitted" ? (
          <Button asChild variant="outline" className="self-start">
            <Link href="/ai">{t("gradeWriting")}</Link>
          </Button>
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("review")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-1 text-sm">
              {items.map((i, k) => {
                const a = ans.get(i.id);
                return (
                  <li key={i.id} className="flex items-center gap-2">
                    <span className="w-8 text-muted-foreground">{k + 1}.</span>
                    <span className="flex-1">{t(`section.${i.section}`)}</span>
                    <Badge variant={a?.is_correct ? "default" : a?.is_correct === false ? "destructive" : a?.score != null ? "secondary" : "outline"}>
                      {a?.score != null ? `${a.score}/${i.points}` : a ? t("pending") : t("unanswered")}
                    </Badge>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
        {analysis ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{t("analysis")}</CardTitle>
              <Badge variant="outline">AI</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p>{analysis.summary_vi}</p>
              {analysis.weaknesses.map((w) => (
                <p key={w.questionType}>
                  <span className="font-medium">{w.questionType}</span> ({Math.round(w.accuracy * 100)}%): {w.advice_vi}
                </p>
              ))}
              <p className="text-muted-foreground">{analysis.timeManagement_vi}</p>
            </CardContent>
          </Card>
        ) : attempt.agent_run_id ? (
          <Button asChild variant="outline" className="self-start">
            <Link href={`/ai/${attempt.agent_run_id}`}>{t("analyze")}</Link>
          </Button>
        ) : null}
      </div>
    </>
  );
}
