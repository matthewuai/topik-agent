import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { topikLevels } from "@/schemas/profile";
import { requireOnboardedUser } from "@/server/auth";
import { browseVocabulary } from "@/server/services/content.service";

const PAGE = 50;

export default async function VocabularyPage({ searchParams }: { searchParams: Promise<{ q?: string; level?: string; page?: string }> }) {
  const sp = await searchParams;
  const { db } = await requireOnboardedUser();
  const t = await getTranslations("vocabulary");
  const tl = await getTranslations("profileForm.level");
  const level = topikLevels.find((l) => l === sp.level);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = (sp.q ?? "").slice(0, 50);
  const { items, total } = await browseVocabulary(db, { q, level, limit: PAGE, offset: (page - 1) * PAGE });
  const qs = (p: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), ...(level ? { level } : {}), page: String(p) })}`;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("count", { total })}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/vocabulary/learn">{t("learnNew")}</Link>
            </Button>
            <Button asChild>
              <Link href="/vocabulary/review">{t("review")}</Link>
            </Button>
          </div>
        }
      />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder={t("search")} className="max-w-xs" aria-label={t("search")} />
        <select name="level" defaultValue={level ?? ""} aria-label={t("level")} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
          <option value="">{t("allLevels")}</option>
          {topikLevels.map((l) => (
            <option key={l} value={l}>
              {tl(l)}
            </option>
          ))}
        </select>
        <Button type="submit" variant="secondary">
          {t("filter")}
        </Button>
      </form>
      {items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {items.map((v) => (
            <li key={v.id} className="flex items-center gap-3 px-4 py-2">
              <span lang="ko" className="w-32 shrink-0 font-medium">
                {v.word}
              </span>
              <span className="min-w-0 flex-1 truncate">{v.meaning_vi}</span>
              {v.pos ? <Badge variant="outline">{v.pos}</Badge> : null}
            </li>
          ))}
        </ul>
      )}
      <nav className="mt-4 flex justify-between" aria-label={t("pagination")}>
        {page > 1 ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={qs(page - 1)}>← {t("prev")}</Link>
          </Button>
        ) : <span />}
        {page * PAGE < total ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={qs(page + 1)}>{t("next")} →</Link>
          </Button>
        ) : null}
      </nav>
    </>
  );
}
