"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createExerciseAction, type AdminState } from "./actions";

const sel = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";
const TEMPLATES: Record<string, { prompt: unknown; key: unknown }> = {
  mcq: { prompt: { stem_ko: "", context_ko: "", options: ["", "", "", ""] }, key: { correct: [0] } },
  word_insertion: { prompt: { stem_ko: "", context_ko: "( ㉠ ) ( ㉡ ) ( ㉢ ) ( ㉣ )", options: ["㉠", "㉡", "㉢", "㉣"] }, key: { correct: [0] } },
  sentence_insertion: { prompt: { stem_ko: "", context_ko: "", options: ["㉠", "㉡", "㉢", "㉣"] }, key: { correct: [0] } },
  ordering: { prompt: { stem_ko: "", items: ["(가)", "(나)", "(다)", "(라)"] }, key: { order: [0, 1, 2, 3] } },
  drag_drop: { prompt: { stem_ko: "", slots: [{ id: "s1", label: "㉠" }], options: [{ id: "o1", text: "" }] }, key: { pairs: { s1: "o1" } } },
  writing: { prompt: { text: "" }, key: null },
};
const TYPES = ["mcq", "word_insertion", "sentence_insertion", "ordering", "drag_drop", "writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay"];

export function ExerciseForm({ audio, levels }: { audio: { id: string; title: string }[]; levels: readonly string[] }) {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<AdminState, FormData>(createExerciseAction, { status: "idle" });
  const [type, setType] = useState("mcq");
  const tpl = TEMPLATES[type.startsWith("writing") ? "writing" : type] ?? TEMPLATES.mcq!;
  const isWriting = type.startsWith("writing");

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3" key={type}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="type">{t("type")}</Label>
        <select id="type" name="type" className={sel} value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="skill">{t("skill")}</Label>
        <select id="skill" name="skill" className={sel} defaultValue={isWriting ? "writing" : "reading"}>
          {["listening", "reading", "writing", "grammar", "vocabulary"].map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="level">{t("level")}</Label>
        <select id="level" name="level" className={sel} defaultValue="topik2_3">{levels.map((l) => <option key={l} value={l}>{l}</option>)}</select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audioId">{t("audioField")}</Label>
        <select id="audioId" name="audioId" className={sel} defaultValue="">
          <option value="">—</option>
          {audio.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="topikQuestionNo">{t("questionNo")}</Label><Input id="topikQuestionNo" name="topikQuestionNo" type="number" min={1} max={54} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="points">{t("pointsField")}</Label><Input id="points" name="points" type="number" step="0.5" defaultValue={isWriting ? 10 : 2} /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="origin">{t("origin")}</Label>
        <select id="origin" name="origin" className={sel} defaultValue="official">
          <option value="official">{t("originOfficial")}</option>
          <option value="curated">{t("originCurated")}</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-3">
        <Label htmlFor="promptJson">{t("promptJson")}</Label>
        <Textarea id="promptJson" name="promptJson" lang="ko" rows={6} className="font-mono text-xs" defaultValue={JSON.stringify(tpl.prompt, null, 2)} />
      </div>
      {!isWriting ? (
        <div className="flex flex-col gap-1.5 sm:col-span-3">
          <Label htmlFor="answerKeyJson">{t("answerKey")}</Label>
          <Textarea id="answerKeyJson" name="answerKeyJson" rows={2} className="font-mono text-xs" defaultValue={JSON.stringify(tpl.key)} />
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5 sm:col-span-3">
        <Label htmlFor="explanationVi">{t("explanation")}</Label>
        <Textarea id="explanationVi" name="explanationVi" rows={2} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="keyVerified" /> {t("keyVerified")}</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="publish" /> {t("publishNow")}</label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" disabled={pending}>{t("create")}</Button>
        {state.status === "ok" ? <p role="status" className="text-sm">{t("saved")}</p> : null}
        {state.status === "error" ? <p role="alert" className="text-sm text-destructive">{t("invalidFields", { fields: state.message ?? "" })}</p> : null}
      </div>
    </form>
  );
}
