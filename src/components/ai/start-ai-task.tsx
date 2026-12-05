"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Task =
  | { task: "grammar.explain"; grammarId: string }
  | { task: "vocabulary.enrich" }
  | { task: "reading.generate"; topicHint?: string; questionCount?: number }
  | { task: "planner.adjust_week" };

/** Starts an AI task and opens its copy-prompt / paste-JSON screen. */
export function StartAiTask({ request, label, withTopic }: { request: Task; label: string; withTopic?: boolean }) {
  const t = useTranslations("ai");
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const body = withTopic && request.task === "reading.generate" ? { ...request, topicHint: topic } : request;
    const res = await fetch("/api/agents", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) {
      const { runId } = (await res.json()) as { runId: string };
      router.push(`/ai/${runId}`);
      return;
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    setError(err.error && t.has(`errors.${err.error}`) ? t(`errors.${err.error}`) : t("errors.generic"));
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {withTopic ? <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t("topicPlaceholder")} className="max-w-xs" aria-label={t("topicPlaceholder")} maxLength={200} /> : null}
        <Button variant="outline" onClick={start} disabled={busy}>
          <Sparkles aria-hidden />
          {label}
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
