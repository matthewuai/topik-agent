"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { generateSecret, generateVapidKeys } from "@/lib/keys";

/** Generates keys entirely in this browser (Web Crypto). Nothing is sent to the server. */
export function KeyGenerator() {
  const t = useTranslations("admin.setup");
  const [vapid, setVapid] = useState<{ pub: string; priv: string } | null>(null);
  const [cron, setCron] = useState<string | null>(null);

  async function makeVapid() {
    const k = await generateVapidKeys();
    setVapid({ pub: k.publicKey, priv: k.privateKey });
  }
  function makeCron() {
    setCron(generateSecret());
  }

  const row = (name: string, value: string) => (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium">{name}</span>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border bg-muted px-2 py-1 text-xs">{value}</code>
        <Button type="button" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(value)}>{t("copy")}</Button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Button type="button" onClick={makeVapid}>{t("makeVapid")}</Button>
          <span className="text-xs text-muted-foreground">{t("localOnly")}</span>
        </div>
        {vapid ? (
          <>
            {row("NEXT_PUBLIC_VAPID_PUBLIC_KEY", vapid.pub)}
            {row("VAPID_PRIVATE_KEY", vapid.priv)}
            {row("VAPID_SUBJECT", "mailto:you@example.com")}
          </>
        ) : null}
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={makeCron}>{t("makeCron")}</Button>
        </div>
        {cron ? (
          <>
            {row("CRON_SECRET", cron)}
            {row(t("vaultSql"), `select vault.update_secret(id, '${cron}') from vault.secrets where name = 'cron_secret';`)}
          </>
        ) : null}
      </section>
    </div>
  );
}
