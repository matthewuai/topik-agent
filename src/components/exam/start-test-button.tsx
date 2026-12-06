"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function StartTestButton({ testId, label }: { testId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await fetch(`/api/mock-tests/${testId}/start`, { method: "POST" });
        if (r.ok) {
          const { attemptId } = (await r.json()) as { attemptId: string };
          router.push(`/mock-tests/attempt/${attemptId}`);
        } else setBusy(false);
      }}
    >
      {label}
    </Button>
  );
}
