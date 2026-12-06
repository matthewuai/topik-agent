import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { ManualRun } from "@/components/ai/manual-run";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/server/auth";
import { getRun } from "@/server/services/ai-jobs.service";
import { doneHrefForRun } from "@/server/services/ai-links.service";

export default async function AiRunPage({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(runId)) notFound();
  const { db, user } = await requireOnboardedUser();
  const run = await getRun(db, user.id, runId);
  if (!run) notFound();
  const t = await getTranslations("ai");
  const title = t.has(`tasks.${run.agent}.${run.task}`) ? t(`tasks.${run.agent}.${run.task}`) : `${run.agent}.${run.task}`;
  const doneHref = await doneHrefForRun(db, user.id, run);

  return (
    <>
      <PageHeader title={title} description={t("manualIntro")} actions={<Badge variant="outline">{t(`status.${run.status}`)}</Badge>} />
      {run.status === "awaiting_manual" && run.manual_prompt ? (
        <ManualRun runId={run.id} prompt={run.manual_prompt} doneHref={doneHref} />
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground">{run.status === "succeeded" ? t("alreadyDone") : t("invalidFinal")}</p>
          <Button asChild>
            <Link href={run.status === "succeeded" ? doneHref : "/ai"}>{t("open")}</Link>
          </Button>
        </div>
      )}
    </>
  );
}
