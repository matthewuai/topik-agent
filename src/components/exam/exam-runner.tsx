"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { SecureAudioPlayer } from "@/components/audio/secure-audio-player";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ExamItem = {
  id: string;
  section: "listening" | "reading" | "writing";
  position: number;
  points: number;
  type: string;
  prompt: Record<string, unknown>;
  audioId: string | null;
  passage: string | null;
};

export type ExamResponse = { choice: number } | { order: number[] } | { pairs: Record<string, string> } | { text: string };
const CHOICE = new Set(["mcq", "word_insertion", "sentence_insertion"]);
const circled = ["①", "②", "③", "④", "⑤"];

function fmt(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ExamRunner({
  attemptId,
  items,
  initial,
  remainingSec,
}: {
  attemptId: string;
  items: ExamItem[];
  initial: Record<string, ExamResponse>;
  remainingSec: number;
}) {
  const t = useTranslations("exam");
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, ExamResponse>>(initial);
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState(remainingSec);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error" | "closed">("idle");
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [endAt] = useState(() => Date.now() + remainingSec * 1000);

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    await fetch(`/api/attempts/${attemptId}/submit`, { method: "POST" }).catch(() => null);
    router.push(`/mock-tests/result/${attemptId}`);
    router.refresh();
  }, [attemptId, router, submitting]);

  useEffect(() => {
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        void submit();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [submit, endAt]);

  const save = useCallback(
    (itemId: string, response: ExamResponse, delay: number) => {
      setAnswers((a) => ({ ...a, [itemId]: response }));
      clearTimeout(timers.current[itemId]);
      timers.current[itemId] = setTimeout(async () => {
        setSaveState("saving");
        const r = await fetch(`/api/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ itemId, response }),
        }).catch(() => null);
        setSaveState(!r ? "error" : r.status === 409 ? "closed" : r.ok ? "idle" : "error");
      }, delay);
    },
    [attemptId],
  );

  const item = items[current];
  const answered = useMemo(() => new Set(Object.keys(answers)), [answers]);
  if (!item) return null;
  const a = answers[item.id];

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-lg border bg-background/95 px-3 py-2 backdrop-blur">
        <Clock className="size-4" aria-hidden />
        <span className={cn("font-mono tabular-nums", left < 300 && "text-destructive")} aria-label={t("timeLeft")} data-testid="exam-timer">
          {fmt(left)}
        </span>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {saveState === "saving" ? t("saving") : saveState === "error" ? t("saveError") : saveState === "closed" ? t("closed") : t("saved")}
        </span>
        <Button size="sm" className="ml-auto" onClick={submit} disabled={submitting}>
          {t("submit")}
        </Button>
      </div>

      <nav aria-label={t("navigator")} className="flex flex-wrap gap-1">
        {items.map((it, i) => (
          <button
            key={it.id}
            onClick={() => setCurrent(i)}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "size-8 rounded-md border text-xs",
              i === current && "border-primary ring-2 ring-primary/30",
              answered.has(it.id) && "bg-accent",
            )}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <section className="flex flex-col gap-3 clay rounded-3xl bg-card p-5" aria-labelledby="q-title">
        <p id="q-title" className="text-sm text-muted-foreground">
          {t(`section.${item.section}`)} · {t("question", { n: current + 1 })} · {t("points", { n: item.points })}
        </p>
        {item.audioId ? <SecureAudioPlayer audioId={item.audioId} /> : null}
        {item.passage ? <p lang="ko" className="rounded-lg bg-muted/40 p-4 whitespace-pre-line">{item.passage}</p> : null}
        {typeof item.prompt.context_ko === "string" ? <p lang="ko" className="rounded-lg bg-muted/40 p-4 whitespace-pre-line">{item.prompt.context_ko}</p> : null}
        {typeof item.prompt.stem_ko === "string" ? <p lang="ko" className="text-lg font-medium">{item.prompt.stem_ko}</p> : null}
        {typeof item.prompt.text === "string" ? <p lang="ko" className="whitespace-pre-line">{item.prompt.text}</p> : null}

        {CHOICE.has(item.type) ? (
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
            {((item.prompt.options as string[]) ?? []).map((opt, i) => {
              const on = a && "choice" in a && a.choice === i;
              return (
                <button
                  key={i}
                  role="radio"
                  aria-checked={!!on}
                  onClick={() => save(item.id, { choice: i }, 0)}
                  className={cn("flex items-center gap-2 rounded-2xl border-2 border-transparent bg-muted px-4 py-3 text-left", on && "border-foreground bg-sun")}
                >
                  <span className="text-muted-foreground">{circled[i] ?? i + 1}</span>
                  <span lang="ko">{opt}</span>
                </button>
              );
            })}
          </div>
        ) : item.type === "ordering" ? (
          <Ordering items={(item.prompt.items as string[]) ?? []} value={a && "order" in a ? a.order : []} onChange={(order) => save(item.id, { order }, 0)} resetLabel={t("reset")} />
        ) : item.type === "drag_drop" ? (
          <DragDrop
            slots={(item.prompt.slots as { id: string; label: string }[]) ?? []}
            options={(item.prompt.options as { id: string; text: string }[]) ?? []}
            value={a && "pairs" in a ? a.pairs : {}}
            onChange={(pairs) => save(item.id, { pairs }, 0)}
            placeholder={t("choose")}
          />
        ) : (
          <Textarea lang="ko" rows={10} aria-label={t("answer")} value={a && "text" in a ? a.text : ""} onChange={(e) => save(item.id, { text: e.target.value }, 800)} />
        )}
      </section>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
          ← {t("prev")}
        </Button>
        <Button variant="outline" onClick={() => setCurrent((c) => Math.min(items.length - 1, c + 1))} disabled={current === items.length - 1}>
          {t("next")} →
        </Button>
      </div>
    </div>
  );
}

function Ordering({ items, value, onChange, resetLabel }: { items: string[]; value: number[]; onChange: (v: number[]) => void; resetLabel: string }) {
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-1">
        {value.map((i, k) => (
          <li key={k} lang="ko" className="rounded-md bg-accent px-3 py-1">
            {k + 1}. {items[i]}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        {items.map((text, i) =>
          value.includes(i) ? null : (
            <Button key={i} variant="outline" size="sm" lang="ko" onClick={() => onChange([...value, i])}>
              {text}
            </Button>
          ),
        )}
        {value.length ? (
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            {resetLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// Accessible alternative to drag-and-drop: one select per slot (same answer format as the IBT item).
function DragDrop({
  slots,
  options,
  value,
  onChange,
  placeholder,
}: {
  slots: { id: string; label: string }[];
  options: { id: string; text: string }[];
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {slots.map((s) => (
        <label key={s.id} className="flex items-center gap-3">
          <span lang="ko" className="w-16 shrink-0 font-medium">{s.label}</span>
          <select
            className="h-9 flex-1 rounded-md border border-input bg-transparent px-3 text-sm"
            value={value[s.id] ?? ""}
            onChange={(e) => {
              const next = { ...value };
              if (e.target.value) next[s.id] = e.target.value;
              else delete next[s.id];
              onChange(next);
            }}
          >
            <option value="">{placeholder}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id} lang="ko">
                {o.text}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
