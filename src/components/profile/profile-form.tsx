"use client";

import { useActionState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { examFormats, topikLevels, uiLocales } from "@/schemas/profile";
import { saveProfile, type ProfileFormState } from "./actions";

export type ProfileDefaults = {
  displayName: string;
  uiLocale: string;
  timezone: string;
  dailyMinutes: number;
  reminderTime: string;
  currentLevel: string;
  examFormat: string;
  targetLevel: string;
  examDate: string;
  targetScore: string;
  gksIntake: string;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Field({ id, label, hint, invalid, children }: { id: string; label: string; hint?: string; invalid?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5" data-invalid={invalid || undefined}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ProfileForm({ defaults, submitLabel }: { defaults: ProfileDefaults; submitLabel: string }) {
  const t = useTranslations("profileForm");
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveProfile, { status: "idle" });
  const bad = (f: string) => state.status === "error" && (state.fields ?? []).includes(f);
  const timeZones = useMemo(() => (typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []), []);

  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <Field id="displayName" label={t("displayName")} invalid={bad("displayName")}>
        <Input id="displayName" name="displayName" defaultValue={defaults.displayName} required maxLength={60} aria-invalid={bad("displayName")} />
      </Field>
      <Field id="uiLocale" label={t("uiLocale")}>
        <select id="uiLocale" name="uiLocale" defaultValue={defaults.uiLocale} className={selectClass}>
          {uiLocales.map((l) => (
            <option key={l} value={l}>
              {t(`locale.${l}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="currentLevel" label={t("currentLevel")} hint={t("currentLevelHint")}>
        <select id="currentLevel" name="currentLevel" defaultValue={defaults.currentLevel} className={selectClass}>
          {topikLevels.map((l) => (
            <option key={l} value={l}>
              {t(`level.${l}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="targetLevel" label={t("targetLevel")}>
        <select id="targetLevel" name="targetLevel" defaultValue={defaults.targetLevel} className={selectClass}>
          {topikLevels.map((l) => (
            <option key={l} value={l}>
              {t(`level.${l}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="examFormat" label={t("examFormat")}>
        <select id="examFormat" name="examFormat" defaultValue={defaults.examFormat} className={selectClass}>
          {examFormats.map((f) => (
            <option key={f} value={f}>
              {t(`format.${f}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="targetScore" label={t("targetScore")} hint={t("targetScoreHint")} invalid={bad("targetScore")}>
        <Input id="targetScore" name="targetScore" type="number" min={0} max={600} defaultValue={defaults.targetScore} aria-invalid={bad("targetScore")} />
      </Field>
      <Field id="examDate" label={t("examDate")} invalid={bad("examDate")}>
        <Input id="examDate" name="examDate" type="date" defaultValue={defaults.examDate} />
      </Field>
      <Field id="gksIntake" label={t("gksIntake")}>
        <Input id="gksIntake" name="gksIntake" defaultValue={defaults.gksIntake} placeholder="2028-embassy" maxLength={40} />
      </Field>
      <Field id="timezone" label={t("timezone")} invalid={bad("timezone")}>
        <Input id="timezone" name="timezone" list="tz-list" defaultValue={defaults.timezone} required aria-invalid={bad("timezone")} />
        <datalist id="tz-list">
          {timeZones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
      </Field>
      <Field id="reminderTime" label={t("reminderTime")} invalid={bad("reminderTime")}>
        <Input id="reminderTime" name="reminderTime" type="time" defaultValue={defaults.reminderTime} required />
      </Field>
      <Field id="dailyMinutes" label={t("dailyMinutes")} invalid={bad("dailyMinutes")}>
        <Input id="dailyMinutes" name="dailyMinutes" type="number" min={15} max={300} step={5} defaultValue={defaults.dailyMinutes} required />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : submitLabel}
        </Button>
        {state.status === "saved" ? <p role="status" className="text-sm text-muted-foreground">{t("saved")}</p> : null}
        {state.status === "error" ? <p role="alert" className="text-sm text-destructive">{t("invalid")}</p> : null}
      </div>
    </form>
  );
}
