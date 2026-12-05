"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function CopyButton({ text, label }: { text: string; label: string }) {
  const t = useTranslations("ai");
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? t("copied") : label}
    </Button>
  );
}

/** Manual provider screen: copy the prompt → run it on claude.ai (Claude Pro) → paste the JSON back. */
export function ManualRun({ runId, prompt, doneHref }: { runId: string; prompt: string; doneHref: string }) {
  const t = useTranslations("ai");
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [repair, setRepair] = useState<string | null>(null);
  const [final, setFinal] = useState(false);
  const [generic, setGeneric] = useState(false);

  async function submit() {
    setBusy(true);
    setErrors(null);
    setGeneric(false);
    const res = await fetch(`/api/jobs/${runId}/manual-result`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      router.push(doneHref);
      router.refresh();
      return;
    }
    const body = (await res.json().catch(() => ({}))) as { errors?: string[]; repairPrompt?: string; final?: boolean };
    if (body.errors) {
      setErrors(body.errors);
      setRepair(body.repairPrompt ?? null);
      setFinal(Boolean(body.final));
      setText("");
    } else setGeneric(true);
    setBusy(false);
  }

  return (
    <ol className="flex flex-col gap-6">
      <li className="flex flex-col gap-2">
        <h2 className="font-semibold">1. {t("step1")}</h2>
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{t("showPrompt")}</summary>
          <pre className="mt-2 max-h-80 overflow-auto text-xs whitespace-pre-wrap">{prompt}</pre>
        </details>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={prompt} label={t("copyPrompt")} />
          <Button asChild variant="outline">
            <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden />
              {t("openClaude")}
            </a>
          </Button>
        </div>
      </li>
      <li className="flex flex-col gap-2">
        <h2 className="font-semibold">2. {t("step2")}</h2>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className="font-mono text-xs" aria-label={t("pasteLabel")} placeholder='{ ... }' disabled={final} />
        <Button onClick={submit} disabled={busy || text.trim().length < 2 || final} className="self-start">
          {busy ? t("checking") : t("submit")}
        </Button>
      </li>
      {errors ? (
        <li role="alert" className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-4 text-sm">
          <p className="font-medium text-destructive">{final ? t("invalidFinal") : t("invalid")}</p>
          <ul className="list-disc pl-5 font-mono text-xs">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          {repair && !final ? <CopyButton text={repair} label={t("copyRepair")} /> : null}
        </li>
      ) : null}
      {generic ? <p role="alert" className="text-sm text-destructive">{t("errors.generic")}</p> : null}
    </ol>
  );
}
