"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createMockTestAction, type AdminState } from "./actions";

const sel = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export function MockTestForm() {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<AdminState, FormData>(createMockTestAction, { status: "idle" });
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5 sm:col-span-3"><Label htmlFor="title">{t("titleField")}</Label><Input id="title" name="title" required /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="kind">{t("kind")}</Label>
        <select id="kind" name="kind" className={sel}><option value="full_topik2">full_topik2</option><option value="section">section</option><option value="mini">mini</option></select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="format">{t("format")}</Label>
        <select id="format" name="format" className={sel}><option value="ibt">IBT</option><option value="pbt">PBT</option></select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="origin">{t("origin")}</Label>
        <select id="origin" name="origin" className={sel}><option value="official">{t("originOfficial")}</option><option value="curated">{t("originCurated")}</option></select>
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="listeningMinutes">{t("minutesListening")}</Label><Input id="listeningMinutes" name="listeningMinutes" type="number" min={0} defaultValue={60} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="readingMinutes">{t("minutesReading")}</Label><Input id="readingMinutes" name="readingMinutes" type="number" min={0} defaultValue={70} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="writingMinutes">{t("minutesWriting")}</Label><Input id="writingMinutes" name="writingMinutes" type="number" min={0} defaultValue={50} /></div>
      <div className="flex flex-col gap-1.5 sm:col-span-3"><Label htmlFor="sourceReference">{t("sourceReference")}</Label><Input id="sourceReference" name="sourceReference" /></div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{t("create")}</Button>
        {state.status === "error" ? <p role="alert" className="text-sm text-destructive">{state.message}</p> : null}
      </div>
    </form>
  );
}
