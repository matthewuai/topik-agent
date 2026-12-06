import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/common/page-header";
import { publishAudioAction } from "@/components/admin/actions";
import { AudioUploadForm } from "@/components/admin/audio-upload-form";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { topikLevels } from "@/schemas/profile";
import { requireAdmin } from "@/server/auth";
import { listAllAudio } from "@/server/services/listening.service";

export default async function AdminAudioPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { db } = await requireAdmin();
  const audio = await listAllAudio(db);
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader title={t("audio")} description={t("audioRules")} />
      {error ? <p role="alert" className="mb-4 text-sm text-destructive">{t(`publishErrors.${error === "checksum_mismatch" ? "checksum" : "rights"}`)}</p> : null}
      <section className="mb-8 rounded-xl border p-4">
        <AudioUploadForm levels={topikLevels} />
      </section>
      {audio.length === 0 ? (
        <EmptyState title={t("noAudio")} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {audio.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{a.title}</span> · {a.source_name}
                <span className="block font-mono text-xs text-muted-foreground">sha256 {a.checksum_sha256.slice(0, 16)}… · {a.id}</span>
              </span>
              <Badge variant="outline">{t(`rightsValues.${a.rights_status}`)}</Badge>
              <Badge variant={a.status === "published" ? "default" : "secondary"}>{a.status}</Badge>
              {a.status !== "published" ? (
                <form action={publishAudioAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <Button size="sm" variant="outline" type="submit">{t("verifyPublish")}</Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
