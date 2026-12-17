"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { postJson } from "@/lib/client/api";

export type McqPrompt = { stem_ko?: string; stem_vi?: string; options: string[] };
type Result = { isCorrect: boolean; score: number; correct: { correct?: number[] }; explanation: { vi?: string } | null };

/** One multiple-choice item. Grading happens on the server; the key arrives only after answering. */
export function McqQuestion({ id, index, prompt }: { id: string; index: number; prompt: McqPrompt }) {
  const t = useTranslations("exercise");
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const correct = result?.correct.correct ?? [];

  async function submit() {
    if (choice === null) return;
    setBusy(true);
    setError(false);
    try {
      setResult(await postJson<Result>(`/api/exercises/${id}/attempt`, { response: { choice } }));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset className="flex flex-col gap-3 clay rounded-3xl bg-card p-5" data-testid="mcq">
      <legend className="sr-only">{t("question", { n: index + 1 })}</legend>
      <span aria-hidden className="w-fit rounded-full bg-muted px-3 py-0.5 text-xs font-extrabold">
        {t("question", { n: index + 1 })}
      </span>
      {prompt.stem_ko ? <p lang="ko" className="text-lg font-medium whitespace-pre-line">{prompt.stem_ko}</p> : null}
      {prompt.stem_vi ? <p className="text-sm text-muted-foreground">{prompt.stem_vi}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {prompt.options.map((opt, i) => (
          <label
            key={i}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-transparent bg-muted px-4 py-3 transition-colors hover:border-foreground/20",
              choice === i && !result && "border-foreground bg-sun",
              result && correct.includes(i) && "border-green-600 bg-mint dark:bg-green-950",
              result && choice === i && !correct.includes(i) && "border-destructive bg-blush dark:bg-red-950",
            )}
          >
            <input type="radio" name={`q-${id}`} className="sr-only" checked={choice === i} disabled={!!result} onChange={() => setChoice(i)} />
            <span className="text-sm text-muted-foreground">{["①", "②", "③", "④", "⑤"][i] ?? i + 1}</span>
            <span lang="ko">{opt}</span>
          </label>
        ))}
      </div>
      {result ? (
        <div role="status" className="flex flex-col gap-1 text-sm">
          <p className={cn("flex items-center gap-1 font-medium", result.isCorrect ? "text-green-700" : "text-destructive")}>
            {result.isCorrect ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
            {result.isCorrect ? t("correct") : t("incorrect")}
          </p>
          {result.explanation?.vi ? <p className="text-muted-foreground">{result.explanation.vi}</p> : null}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={submit} disabled={choice === null || busy}>
            {t("check")}
          </Button>
          {error ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
        </div>
      )}
    </fieldset>
  );
}
