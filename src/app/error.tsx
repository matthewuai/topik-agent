"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <ErrorState title={t("error")} retryLabel={t("retry")} onRetry={reset} />
    </main>
  );
}
