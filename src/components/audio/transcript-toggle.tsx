"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function TranscriptToggle({ transcript }: { transcript: string }) {
  const t = useTranslations("listening");
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? t("hideTranscript") : t("showTranscript")}
      </Button>
      {open ? <p lang="ko" className="rounded-lg bg-muted/40 p-4 whitespace-pre-line">{transcript}</p> : null}
    </div>
  );
}
