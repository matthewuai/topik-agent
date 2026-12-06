"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common");
  return <ErrorState title={t("error")} retryLabel={t("retry")} onRetry={reset} />;
}
