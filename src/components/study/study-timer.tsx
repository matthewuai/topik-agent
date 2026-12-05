"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client/api";

type Skill = "vocabulary" | "grammar" | "listening" | "reading" | "writing" | "review";

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Logs a study session: starts on mount, counts only while the tab is visible, and on
 * "Finish" records active seconds and (when linked to a daily task) marks it done.
 */
export function StudyTimer({ skill, taskId, plannedMinutes }: { skill: Skill; taskId?: string; plannedMinutes?: number }) {
  const t = useTranslations("study");
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    postJson<{ id: string }>("/api/sessions", { skill, dailyTaskId: taskId ?? null })
      .then((r) => setSessionId(r.id))
      .catch(() => setSessionId(null));
  }, [skill, taskId]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const finish = useCallback(
    async (completeTask: boolean) => {
      if (!sessionId) return router.push("/today");
      setSaving(true);
      try {
        await postJson(`/api/sessions/${sessionId}`, { activeSeconds: seconds, completeTask }, "PATCH");
      } finally {
        router.push("/today");
        router.refresh();
      }
    },
    [router, seconds, sessionId],
  );

  return (
    <div className="sticky top-0 z-10 mb-4 flex items-center gap-3 rounded-lg border bg-background/95 px-3 py-2 backdrop-blur">
      <Timer className="size-4 text-muted-foreground" aria-hidden />
      <span className="font-mono tabular-nums" aria-label={t("elapsed")}>
        {fmt(seconds)}
      </span>
      {plannedMinutes ? <span className="text-sm text-muted-foreground">/ {plannedMinutes}:00</span> : null}
      <div className="ml-auto flex gap-2">
        <Button size="sm" onClick={() => finish(true)} disabled={saving}>
          {taskId ? t("finishTask") : t("finish")}
        </Button>
      </div>
    </div>
  );
}
