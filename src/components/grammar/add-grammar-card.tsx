"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client/api";

export function AddGrammarCard({ grammarId, learned }: { grammarId: string; learned: boolean }) {
  const t = useTranslations("grammar");
  const [added, setAdded] = useState(learned);
  const [busy, setBusy] = useState(false);
  if (added) return <p className="text-sm text-muted-foreground">{t("inReview")}</p>;
  return (
    <Button
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await postJson(`/api/grammar/${grammarId}/card`, {});
          setAdded(true);
        } finally {
          setBusy(false);
        }
      }}
    >
      {t("addToReview")}
    </Button>
  );
}
