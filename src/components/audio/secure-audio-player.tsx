"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

/** Fetches a short-lived signed URL; the file is never public and never modified. */
export function SecureAudioPlayer({ audioId }: { audioId: string }) {
  const t = useTranslations("listening");
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(`/api/audio/${audioId}/signed-url`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((b: { url: string }) => setUrl(b.url))
      .catch(() => setError(true));
  }, [audioId]);
  if (error) return <p role="alert" className="text-sm text-destructive">{t("audioError")}</p>;
  if (!url) return <div className="h-12 animate-pulse rounded-md bg-muted" aria-busy="true" />;
  return (
    <audio controls preload="metadata" src={url} className="w-full" controlsList="nodownload">
      {t("noAudioSupport")}
    </audio>
  );
}
