import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import type { Database } from "@/types/database";

export type GksFact = Tables<"gks_facts">;
export type ChecklistItem = Tables<"gks_checklist">;

/** RLS returns only published facts to learners (admins also see drafts). */
export async function listFacts(db: Db, opts: { publishedOnly: boolean }): Promise<GksFact[]> {
  let q = db.from("gks_facts").select("*").order("fact_date", { ascending: true, nullsFirst: false }).order("created_at");
  if (opts.publishedOnly) q = q.eq("status", "published");
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function insertFact(db: Db, row: Database["public"]["Tables"]["gks_facts"]["Insert"]): Promise<void> {
  const { error } = await db.from("gks_facts").insert(row);
  if (error) throw error;
}

export async function setFactStatus(db: Db, id: string, patch: Partial<Pick<GksFact, "status" | "verified_at">>): Promise<void> {
  const { error } = await db.from("gks_facts").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listChecklist(db: Db, userId: string): Promise<ChecklistItem[]> {
  const { data, error } = await db.from("gks_checklist").select("*").eq("user_id", userId).order("created_at");
  if (error) throw error;
  return data;
}

export async function addChecklistItem(db: Db, userId: string, row: { title: string; fact_id?: string | null }): Promise<void> {
  const { error } = await db.from("gks_checklist").upsert({ user_id: userId, title: row.title, fact_id: row.fact_id ?? null }, { onConflict: "user_id,fact_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function setChecklistDone(db: Db, userId: string, id: string, done: boolean): Promise<void> {
  const { error } = await db.from("gks_checklist").update({ done_at: done ? new Date().toISOString() : null }).eq("user_id", userId).eq("id", id);
  if (error) throw error;
}

export async function deleteChecklistItem(db: Db, userId: string, id: string): Promise<void> {
  const { error } = await db.from("gks_checklist").delete().eq("user_id", userId).eq("id", id);
  if (error) throw error;
}
