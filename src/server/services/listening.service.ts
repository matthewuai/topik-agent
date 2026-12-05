import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/server/supabase-types";
import { downloadAudio, getAudio, insertAudio, listAudio, signAudioUrl, updateAudio, type AudioAsset } from "@/server/repositories/audio.repository";
import { listAudioExercises } from "@/server/repositories/content.repository";

const SIGNED_URL_SECONDS = 300; // ≤ 5 min (docs/08 security checklist)

export const listPublishedAudio = (db: Db) => listAudio(db, { publishedOnly: true });
export const listAllAudio = (db: Db) => listAudio(db, { publishedOnly: false });

export async function getListeningItem(db: Db, audioId: string) {
  const audio = await getAudio(db, audioId);
  if (!audio || audio.status !== "published") return null;
  return { audio, exercises: await listAudioExercises(db, audioId) };
}

/** Short-lived signed URL, only for audio the learner may see (RLS) and that is published. */
export async function signedUrlFor(db: Db, audioId: string): Promise<string | null> {
  const audio = await getAudio(db, audioId);
  if (!audio || audio.status !== "published") return null;
  return signAudioUrl(createAdminClient(), audio.storage_path, SIGNED_URL_SECONDS);
}

export function sha256Hex(buf: ArrayBuffer): string {
  return createHash("sha256").update(Buffer.from(buf)).digest("hex");
}

/**
 * Registers an uploaded file. The checksum is computed here from the stored bytes (never trusted
 * from the browser) so later tampering is detectable. Starts as draft.
 */
export async function registerAudio(
  db: Db,
  form: {
    storagePath: string;
    title: string;
    sourceName: string;
    sourceUrl?: string;
    sourceReference?: string;
    level: AudioAsset["level"];
    transcript?: string;
    transcriptSource?: "curated" | "official";
    rightsStatus: AudioAsset["rights_status"];
    rightsNotes?: string;
  },
) {
  const bytes = await downloadAudio(createAdminClient(), form.storagePath);
  return insertAudio(db, {
    title: form.title,
    source_name: form.sourceName,
    source_url: form.sourceUrl ?? null,
    source_reference: form.sourceReference || null,
    level: form.level,
    storage_path: form.storagePath,
    checksum_sha256: sha256Hex(bytes),
    transcript: form.transcript || null,
    transcript_source: form.transcript ? (form.transcriptSource ?? "curated") : null,
    rights_status: form.rightsStatus,
    rights_notes: form.rightsNotes || null,
    status: "draft",
  });
}

/** Verifies rights and publishes; the DB constraint rejects anything without verified rights. */
export async function publishAudio(db: Db, adminUserId: string, audioId: string) {
  const audio = await getAudio(db, audioId);
  if (!audio) return { ok: false as const, reason: "not_found" };
  const bytes = await downloadAudio(createAdminClient(), audio.storage_path);
  if (sha256Hex(bytes) !== audio.checksum_sha256) return { ok: false as const, reason: "checksum_mismatch" };
  if (!["personal_use", "licensed", "public_domain"].includes(audio.rights_status)) return { ok: false as const, reason: "rights" };
  await updateAudio(db, audioId, { verified_by: adminUserId, verified_at: new Date().toISOString(), status: "published" });
  return { ok: true as const };
}
