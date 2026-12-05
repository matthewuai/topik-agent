"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { registerAudioAction, type AdminState } from "./actions";

const sel = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

/** Uploads the original file unchanged to the private bucket (admin RLS), then registers it. */
export function AudioUploadForm({ levels }: { levels: readonly string[] }) {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<AdminState, FormData>(registerAudioAction, { status: "idle" });
  const [path, setPath] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function upload(file: File) {
    setUploading(true);
    setUploadError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "mp3";
    const name = `${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from("audio").upload(name, file, { contentType: file.type, upsert: false });
    if (error) setUploadError(error.message);
    else setPath(name);
    setUploading(false);
  }

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="file">{t("file")}</Label>
        <Input id="file" type="file" accept="audio/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <input type="hidden" name="storagePath" value={path} />
        <p className="text-xs text-muted-foreground">{uploading ? t("uploading") : path ? t("uploaded", { path }) : t("fileHint")}</p>
        {uploadError ? <p role="alert" className="text-sm text-destructive">{uploadError}</p> : null}
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="title">{t("titleField")}</Label><Input id="title" name="title" required /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="sourceName">{t("sourceName")}</Label><Input id="sourceName" name="sourceName" required placeholder="TOPIK 83회 (topik.go.kr)" /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="sourceUrl">{t("sourceUrl")}</Label><Input id="sourceUrl" name="sourceUrl" type="url" /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="sourceReference">{t("sourceReference")}</Label><Input id="sourceReference" name="sourceReference" placeholder="Q1–Q4" /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="level">{t("level")}</Label>
        <select id="level" name="level" className={sel} defaultValue="topik2_3">{levels.map((l) => <option key={l} value={l}>{l}</option>)}</select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rightsStatus">{t("rights")}</Label>
        <select id="rightsStatus" name="rightsStatus" className={sel} defaultValue="unknown">
          {["unknown", "personal_use", "licensed", "public_domain", "prohibited"].map((r) => <option key={r} value={r}>{t(`rightsValues.${r}`)}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2"><Label htmlFor="rightsNotes">{t("rightsNotes")}</Label><Input id="rightsNotes" name="rightsNotes" /></div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="transcript">{t("transcript")}</Label>
        <Textarea id="transcript" name="transcript" lang="ko" rows={4} />
        <select name="transcriptSource" aria-label={t("transcriptSource")} className={sel} defaultValue="official">
          <option value="official">{t("transcriptOfficial")}</option>
          <option value="curated">{t("transcriptCurated")}</option>
        </select>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending || !path}>{t("register")}</Button>
        {state.status === "ok" ? <p role="status" className="text-sm">{t("saved")}</p> : null}
        {state.status === "error" ? <p role="alert" className="text-sm text-destructive">{state.message}</p> : null}
      </div>
    </form>
  );
}
