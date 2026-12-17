import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { topikLevels } from "@/schemas/profile";
import { requireOnboardedUser } from "@/server/auth";
import { browseVocabulary } from "@/server/services/content.service";
import { levelChipClass } from "@/components/study/level-style";
import { cn } from "@/lib/utils";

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
      <PageHeader tone="mint" ko="어휘"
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
      <form className="mb-3 flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder={t("search")} className="h-10 max-w-xs rounded-full bg-card px-4" aria-label={t("search")} />
        {level ? <input type="hidden" name="level" value={level} /> : null}
        <Button type="submit" className="h-10 rounded-full px-5">
          {t("filter")}
        </Button>
      </form>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label={t("level")}>
        {[undefined, ...topikLevels].map((l) => {
          const active = l === level;
          const href = `?${new URLSearchParams({ ...(q ? { q } : {}), ...(l ? { level: l } : {}) })}`;
          return (
            <Link
              key={l ?? "all"}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-xs font-extrabold transition-colors",
                active ? "border-foreground" : "border-transparent hover:border-foreground/30",
                l ? levelChipClass(l) : "bg-card",
              )}
            >
              {l ? tl(l) : t("allLevels")}
            </Link>
          );
        })}
      </nav>
      {items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map((v) => (
            <li key={v.id} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
              <span className={cn("size-2.5 shrink-0 rounded-full", levelChipClass(v.level))} title={tl(v.level)} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2">
                  <span lang="ko" className="text-lg font-extrabold">
                    {v.word}
                  </span>
                  {v.hanja ? (
                    <span lang="ko" className="text-xs font-bold text-muted-foreground">
                      {v.hanja}
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-sm font-semibold text-muted-foreground">{v.meaning_vi}</p>
              </div>
              {v.pos ? <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">{v.pos}</span> : null}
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
