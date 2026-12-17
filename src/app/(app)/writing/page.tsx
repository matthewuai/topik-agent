import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/server/auth";
import { listSubmissions } from "@/server/services/writing.service";

export default async function WritingListPage() {
  const { db, user } = await requireOnboardedUser();
  const subs = await listSubmissions(db, user.id);
  const t = await getTranslations("writing");
  const format = await getFormatter();
  return (
    <>
      <PageHeader tone="sun" ko="쓰기"
        title={t("title")}
        description={t("description")}
        actions={
          <Button asChild>
            <Link href="/writing/new">{t("new")}</Link>
          </Button>
        }
      />
      {subs.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden clay rounded-3xl bg-card">
          {subs.map((s) => {
            const fb = Array.isArray(s.writing_feedback) ? s.writing_feedback[0] : s.writing_feedback;
            return (
              <li key={s.id}>
                <Link href={`/writing/${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
                  <span className="w-40 shrink-0 text-sm">{t(`types.${s.question_type}`)}</span>
                  <span lang="ko" className="min-w-0 flex-1 truncate text-muted-foreground">{s.text_ko}</span>
                  <span className="text-xs text-muted-foreground">{format.dateTime(new Date(s.created_at), { dateStyle: "short" })}</span>
                  {fb ? <Badge>{`${fb.score}/${fb.max_score}`}</Badge> : <Badge variant="outline">{t("waiting")}</Badge>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
