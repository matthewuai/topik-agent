"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createGksFactAction, type AdminState } from "./actions";

const sel = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export function GksFactForm() {
  const t = useTranslations("admin");
  const tg = useTranslations("gks");
  const [state, action, pending] = useActionState<AdminState, FormData>(createGksFactAction, { status: "idle" });
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5 sm:col-span-3"><Label htmlFor="title_vi">{t("titleField")}</Label><Input id="title_vi" name="title_vi" required maxLength={200} /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="kind">{t("kind")}</Label>
        <select id="kind" name="kind" className={sel}>
          {(["deadline", "requirement", "document", "info"] as const).map((k) => <option key={k} value={k}>{tg(`kinds.${k}`)}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="fact_date">{t("factDate")}</Label><Input id="fact_date" name="fact_date" type="date" /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="intake">{t("intake")}</Label><Input id="intake" name="intake" required defaultValue="2028-embassy" /></div>
      <div className="flex flex-col gap-1.5 sm:col-span-3"><Label htmlFor="body_vi">{t("factBody")}</Label><Textarea id="body_vi" name="body_vi" rows={3} maxLength={2000} /></div>
      <div className="flex flex-col gap-1.5 sm:col-span-3"><Label htmlFor="source_url">{t("sourceUrl")}</Label><Input id="source_url" name="source_url" type="url" required pattern="https://.*" placeholder="https://www.studyinkorea.go.kr/…" /></div>
      <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="verified" /> {t("factVerified")}</label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" disabled={pending}>{t("register")}</Button>
        {state.status === "ok" ? <p className="text-sm text-muted-foreground">{t("saved")}</p> : null}
        {state.status === "error" ? <p role="alert" className="text-sm text-destructive">{state.message}</p> : null}
      </div>
    </form>
  );
}
