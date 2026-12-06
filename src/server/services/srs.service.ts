import "server-only";
import { review, type CardState, type Rating, type State } from "@/server/domain/fsrs";
import type { Db } from "@/server/supabase-types";
import { listVocabularyForLearning } from "@/server/repositories/content.repository";
import {
  getCard,
  hasGrammarCard,
  insertCards,
  insertReview,
  listCardedVocabularyIds,
  listDueCards,
  updateCard,
  type Card,
} from "@/server/repositories/srs.repository";


export function toCardState(c: Card): CardState {
  return {
    dueAt: new Date(c.due_at),
    stability: c.stability,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as State,
    lastReviewAt: c.last_review_at ? new Date(c.last_review_at) : null,
  };
}

export async function getReviewQueue(db: Db, userId: string, limit = 50, now = new Date()) {
  return listDueCards(db, userId, now, limit);
}

/** Next `count` unseen words at or below the learner's level, most frequent first. */
export async function nextNewWords(db: Db, userId: string, level: string, count: number) {
  const [all, carded] = await Promise.all([listVocabularyForLearning(db, level), listCardedVocabularyIds(db, userId)]);
  return all.filter((v) => !carded.has(v.id)).slice(0, count);
}

export async function addVocabularyCards(db: Db, userId: string, vocabularyIds: string[]) {
  const carded = await listCardedVocabularyIds(db, userId);
  await insertCards(db, userId, vocabularyIds.filter((id) => !carded.has(id)).map((id) => ({ vocabulary_id: id })));
}

/** Applies one FSRS rating and appends the review log. Returns the new due date. */
export async function rateCard(
  db: Db,
  userId: string,
  cardId: string,
  rating: Rating,
  mode: "recognition" | "recall" | "typing",
  now = new Date(),
) {
  const card = await getCard(db, userId, cardId);
  if (!card) return null;
  const out = review(toCardState(card), rating, now);
  await updateCard(db, userId, cardId, {
    due_at: out.card.dueAt.toISOString(),
    stability: out.card.stability,
    difficulty: out.card.difficulty,
    reps: out.card.reps,
    lapses: out.card.lapses,
    state: out.card.state,
    last_review_at: now.toISOString(),
  });
  await insertReview(db, {
    user_id: userId,
    card_id: cardId,
    rating,
    elapsed_days: out.elapsedDays,
    scheduled_days: out.scheduledDays,
    review_mode: mode,
  });
  return { dueAt: out.card.dueAt.toISOString(), scheduledDays: out.scheduledDays };
}

export async function addGrammarCard(db: Db, userId: string, grammarId: string) {
  if (await hasGrammarCard(db, userId, grammarId)) return;
  await insertCards(db, userId, [{ grammar_id: grammarId }]);
}
