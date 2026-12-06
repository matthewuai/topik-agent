import "server-only";
import type { GksFactForm } from "@/schemas/gks";
import type { Db } from "@/server/supabase-types";
import {
  addChecklistItem,
  deleteChecklistItem,
  insertFact,
  listChecklist,
  listFacts,
  setChecklistDone,
  setFactStatus,
  type GksFact,
} from "@/server/repositories/gks.repository";

/** Learner view: only verified, published facts (every one carries its source URL). */
export async function gksOverview(db: Db, userId: string, today: string) {
  const [facts, checklist] = await Promise.all([listFacts(db, { publishedOnly: true }), listChecklist(db, userId)]);
  const upcoming = facts.filter((f) => f.kind === "deadline" && f.fact_date && f.fact_date >= today);
  const inChecklist = new Set(checklist.map((c) => c.fact_id).filter(Boolean));
  return { facts, upcoming, checklist, inChecklist };
}

export async function addFactToChecklist(db: Db, userId: string, fact: Pick<GksFact, "id" | "title_vi">) {
  await addChecklistItem(db, userId, { title: fact.title_vi, fact_id: fact.id });
}

export const addCustomItem = (db: Db, userId: string, title: string) => addChecklistItem(db, userId, { title });
export { setChecklistDone, deleteChecklistItem, listFacts };

/** Admin: create a fact; "verified" publishes it (DB requires verified_at for published). */
export async function createFact(db: Db, form: GksFactForm) {
  const verified = form.verified === "on";
  await insertFact(db, {
    intake: form.intake,
    kind: form.kind,
    title_vi: form.title_vi,
    body_vi: form.body_vi || null,
    fact_date: form.fact_date || null,
    source_url: form.source_url,
    verified_at: verified ? new Date().toISOString() : null,
    status: verified ? "published" : "draft",
  });
}

export async function archiveFact(db: Db, id: string) {
  await setFactStatus(db, id, { status: "archived" });
}

export async function verifyAndPublishFact(db: Db, id: string) {
  await setFactStatus(db, id, { status: "published", verified_at: new Date().toISOString() });
}
