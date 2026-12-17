import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowDot } from "@/components/brand/arrow-dot";
import type { Tables } from "@/types/database-helpers";

type Example = { ko?: string; vi?: string; en?: string };

export async function WordOfDayCard({ word }: { word: Tables<"vocabulary"> }) {
  const t = await getTranslations("motivation");
  const locale = await getLocale();
  const examples = Array.isArray(word.examples) ? (word.examples as Example[]) : [];
  const ex = examples.find((e) => e && typeof e.ko === "string");
  const meaning = locale === "en" && word.meaning_en ? word.meaning_en : word.meaning_vi;
  return (
    <section className="clay flex h-full flex-col gap-3 rounded-3xl bg-card p-5">
      <span className="w-fit rounded-full bg-sun px-3 py-1 text-xs font-extrabold">{t("wordOfDay")}</span>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span lang="ko" className="text-4xl font-black">
          {word.word}
        </span>
        {word.hanja ? (
          <span lang="ko" className="text-lg font-bold text-muted-foreground">
            {word.hanja}
          </span>
        ) : null}
        {word.pos ? <span className="text-xs font-bold text-muted-foreground">{word.pos}</span> : null}
      </div>
      <p className="text-lg font-bold">{meaning}</p>
      {ex ? (
        <div className="rounded-2xl bg-muted px-4 py-3 text-sm">
          <p lang="ko" className="font-semibold">
            {ex.ko}
          </p>
          {(locale === "en" ? ex.en ?? ex.vi : ex.vi) ? <p className="mt-1 text-muted-foreground">{locale === "en" ? ex.en ?? ex.vi : ex.vi}</p> : null}
        </div>
      ) : null}
      <Link
        href={`/vocabulary?${new URLSearchParams({ q: word.word })}`}
        className="flex w-fit items-center gap-2 rounded-full bg-primary py-1.5 pr-3.5 pl-4 text-sm font-bold text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {t("lookUp")}
        <ArrowDot />
      </Link>
    </section>
  );
}
