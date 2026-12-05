import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type Card = Tables<"vocabulary_cards">;
export type Vocabulary = Tables<"vocabulary">;
export type GrammarPoint = Tables<"grammar_points">;

export type QueueItem = Card & {
  vocabulary: Pick<Vocabulary, "word" | "meaning_vi" | "meaning_en" | "pos" | "hanja" | "examples"> | null;
  grammar_points: Pick<GrammarPoint, "pattern" | "meaning_vi" | "meaning_en" | "slug" | "examples"> | null;
};

export async function countDueCards(db: Db, userId: string, now: Date): Promise<number> {
  const { count, error } = await db
    .from("vocabulary_cards")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("suspended", false)
    .lte("due_at", now.toISOString());
  if (error) throw error;
  return count ?? 0;
}

export async function listDueCards(db: Db, userId: string, now: Date, limit: number): Promise<QueueItem[]> {
  const { data, error } = await db
    .from("vocabulary_cards")
    .select("*, vocabulary(word, meaning_vi, meaning_en, pos, hanja, examples), grammar_points(pattern, meaning_vi, meaning_en, slug, examples)")
    .eq("user_id", userId)
    .eq("suspended", false)
    .lte("due_at", now.toISOString())
    .order("due_at")
    .limit(limit);
  if (error) throw error;
  return data as QueueItem[];
}

export async function getCard(db: Db, userId: string, cardId: string): Promise<Card | null> {
  const { data, error } = await db.from("vocabulary_cards").select("*").eq("user_id", userId).eq("id", cardId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateCard(db: Db, userId: string, cardId: string, patch: Partial<Card>): Promise<void> {
  const { error } = await db.from("vocabulary_cards").update(patch).eq("user_id", userId).eq("id", cardId);
  if (error) throw error;
}

export async function insertReview(
  db: Db,
  row: { user_id: string; card_id: string; rating: number; elapsed_days: number; scheduled_days: number; review_mode: string },
): Promise<void> {
  const { error } = await db.from("vocabulary_reviews").insert(row);
  if (error) throw error;
}

export async function listCardedVocabularyIds(db: Db, userId: string): Promise<Set<string>> {
  const { data, error } = await db.from("vocabulary_cards").select("vocabulary_id").eq("user_id", userId).not("vocabulary_id", "is", null);
  if (error) throw error;
  return new Set(data.map((r) => r.vocabulary_id).filter((v): v is string => v !== null));
}

export async function hasGrammarCard(db: Db, userId: string, grammarId: string): Promise<boolean> {
  const { count, error } = await db
    .from("vocabulary_cards")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("grammar_id", grammarId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function listCardedGrammarIds(db: Db, userId: string): Promise<Set<string>> {
  const { data, error } = await db.from("vocabulary_cards").select("grammar_id").eq("user_id", userId).not("grammar_id", "is", null);
  if (error) throw error;
  return new Set(data.map((r) => r.grammar_id).filter((v): v is string => v !== null));
}

export async function insertCards(db: Db, userId: string, items: { vocabulary_id?: string; grammar_id?: string }[]): Promise<void> {
  if (items.length === 0) return;
  const { error } = await db.from("vocabulary_cards").insert(items.map((i) => ({ ...i, user_id: userId })));
  if (error) throw error;
}
