"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/client/api";
import { cn } from "@/lib/utils";


const RATING_BG = { 1: "bg-blush hover:bg-blush/80", 2: "bg-sun hover:bg-sun/80", 3: "bg-mint hover:bg-mint/80", 4: "bg-sky hover:bg-sky/80" } as const;
export type DeckCard = {
  id: string;
  front: string; // Korean word or grammar pattern
  back: string; // Vietnamese meaning
  extra?: string; // part of speech / hanja / example
  kind: "vocabulary" | "grammar";
};

type Mode = "recognition" | "typing";

const normalize = (s: string) => s.normalize("NFC").trim().replace(/\s+/g, " ");

/** FSRS review: flip cards (Korean → meaning) or typing (meaning → type the Korean). */
export function ReviewDeck({ cards }: { cards: DeckCard[] }) {
  const t = useTranslations("review");
  const [mode, setMode] = useState<Mode>("recognition");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [done, setDone] = useState(0);

  const card = cards[index];
  if (!card) {
    return (
      <div role="status" className="flex flex-col items-center gap-2 clay rounded-3xl bg-mint p-8 text-center">
        <p className="text-lg font-extrabold">{t("finished", { count: done })}</p>
      </div>
    );
  }

  const typingCorrect = normalize(typed) === normalize(card.front);
  const useTyping = mode === "typing" && card.kind === "vocabulary";

  async function rate(rating: 1 | 2 | 3 | 4) {
    if (!card) return;
    setBusy(true);
    setError(false);
    try {
      await postJson("/api/reviews", { cardId: card.id, rating, mode: useTyping ? "typing" : "recognition" });
      setDone((d) => d + 1);
      setIndex((i) => i + 1);
      setRevealed(false);
      setTyped("");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{t("progress", { current: index + 1, total: cards.length })}</span>
        <div className="flex gap-1" role="group" aria-label={t("mode")}>
          {(["recognition", "typing"] as const).map((m) => (
            <Button key={m} size="xs" variant={mode === m ? "secondary" : "ghost"} onClick={() => setMode(m)} aria-pressed={mode === m}>
              {t(`modes.${m}`)}
            </Button>
          ))}
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-card" aria-hidden>
        <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${(index / Math.max(1, cards.length)) * 100}%` }} />
      </div>
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl bg-card p-8 text-center shadow-[0_6px_0_0_var(--mint)]" data-testid="flashcard">
        {useTyping ? (
          <>
            <p className="text-xl">{card.back}</p>
            <form
              className="flex w-full max-w-xs gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setRevealed(true);
              }}
            >
              <Input lang="ko" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={t("typeKorean")} disabled={revealed} autoFocus />
              <Button type="submit" disabled={revealed}>
                {t("check")}
              </Button>
            </form>
            {revealed ? (
              <p className={cn("text-2xl font-semibold", typingCorrect ? "text-green-700" : "text-destructive")} lang="ko">
                {card.front}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p lang="ko" className="text-5xl font-black">
              {card.front}
            </p>
            {card.extra ? <p className="text-sm text-muted-foreground">{card.extra}</p> : null}
            {revealed ? <p className="rounded-full bg-sun px-4 py-1 text-xl font-bold">{card.back}</p> : null}
          </>
        )}
      </div>

      {!revealed ? (
        !useTyping ? (
          <Button size="lg" onClick={() => setRevealed(true)}>
            {t("show")}
          </Button>
        ) : null
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {([1, 2, 3, 4] as const).map((r) => (
            <Button
              key={r}
              variant="outline"
              className={cn("h-12 rounded-2xl border-0 text-base font-extrabold text-foreground", RATING_BG[r])}
              disabled={busy}
              onClick={() => rate(useTyping && !typingCorrect && r > 1 ? 1 : r)}
            >
              {t(`rating.${r}`)}
            </Button>
          ))}
        </div>
      )}
      {error ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
    </div>
  );
}
