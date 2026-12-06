import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type AudioAsset = Tables<"audio_assets">;

export async function listAudio(db: Db, opts: { publishedOnly: boolean }): Promise<AudioAsset[]> {
  let q = db.from("audio_assets").select("*");
  if (opts.publishedOnly) q = q.eq("status", "published");
  const { data, error } = await q.order("level").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getAudio(db: Db, id: string): Promise<AudioAsset | null> {
  const { data, error } = await db.from("audio_assets").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertAudio(db: Db, row: Omit<Partial<AudioAsset>, "id"> & Pick<AudioAsset, "title" | "source_name" | "level" | "storage_path" | "checksum_sha256">) {
  const { data, error } = await db.from("audio_assets").insert(row).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateAudio(db: Db, id: string, patch: Partial<AudioAsset>) {
  const { error } = await db.from("audio_assets").update(patch).eq("id", id);
  if (error) throw error;
}

/** Downloads the stored file (service role) so the server computes the checksum itself. */
export async function downloadAudio(admin: Db, path: string): Promise<ArrayBuffer> {
  const { data, error } = await admin.storage.from("audio").download(path);
  if (error) throw error;
  return data.arrayBuffer();
}

export async function signAudioUrl(admin: Db, path: string, seconds: number): Promise<string> {
  const { data, error } = await admin.storage.from("audio").createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}
