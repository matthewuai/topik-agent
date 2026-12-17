"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client/api";

export type LearnWord = { id: string; word: string; meaning: string; pos: string | null; example?: { ko: string; vi: string } };

/** Shows today's new words; "learned" adds them to the FSRS deck (due now) and opens review. */
export function LearnWords({ words, taskId }: { words: LearnWord[]; taskId?: string }) {
  const t = useTranslations("learn");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function addAll() {
    setBusy(true);
    setError(false);
    try {
      await postJson("/api/vocabulary/learn", { vocabularyIds: words.map((w) => w.id) });
      router.push(`/vocabulary/review${taskId ? `?task=${taskId}` : ""}`);
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="grid gap-2 sm:grid-cols-2">
        {words.map((w) => (
          <li key={w.id} className="rounded-2xl bg-card p-4">
            <p className="flex items-baseline gap-2">
              <span lang="ko" className="text-2xl font-black">
                {w.word}
              </span>
              {w.pos ? <span className="text-xs text-muted-foreground">{w.pos}</span> : null}
            </p>
            <p className="font-semibold">{w.meaning}</p>
            {w.example ? (
              <p className="mt-1 text-sm text-muted-foreground">
                <span lang="ko">{w.example.ko}</span> · {w.example.vi}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <Button onClick={addAll} disabled={busy} className="self-start">
        {t("addToReview", { count: words.length })}
      </Button>
      {error ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
    </div>
  );
}
