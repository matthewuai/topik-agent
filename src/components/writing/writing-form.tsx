"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WonGoJiEditor } from "./wongoji-editor";

const TYPES = ["writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"] as const;
type WType = (typeof TYPES)[number];
const RANGES: Record<WType, { min: number; max: number } | null> = {
  writing_51_52: null,
  writing_53: { min: 200, max: 300 },
  writing_54: { min: 600, max: 700 },
  writing_ibt_short: { min: 200, max: 300 },
  writing_ibt_essay: { min: 600, max: 700 },
};

export function WritingForm({ defaultType }: { defaultType: WType }) {
  const t = useTranslations("writing");
  const router = useRouter();
  const [type, setType] = useState<WType>(defaultType);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const started = useRef(Date.now());

  async function submit() {
    setBusy(true);
    setError(false);
    const res = await fetch("/api/writing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionType: type, prompt, answer, timeSpentSec: Math.round((Date.now() - started.current) / 1000) }),
    });
    if (res.ok) {
      const { runId } = (await res.json()) as { runId: string };
      router.push(`/ai/${runId}`);
      return;
    }
    setError(true);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="qtype">{t("type")}</Label>
        <select id="qtype" value={type} onChange={(e) => setType(e.target.value as WType)} className="h-9 max-w-sm rounded-md border border-input bg-transparent px-3 text-sm">
          {TYPES.map((x) => (
            <option key={x} value={x}>
              {t(`types.${x}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prompt">{t("prompt")}</Label>
        <Textarea id="prompt" lang="ko" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} placeholder={t("promptHint")} />
      </div>
      <WonGoJiEditor value={answer} onChange={setAnswer} range={RANGES[type]} />
      <div className="flex items-center gap-3">
        <Button onClick={submit} disabled={busy || prompt.trim().length < 5 || answer.trim().length < 1}>
          {t("submit")}
        </Button>
        {error ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
      </div>
    </div>
  );
}
