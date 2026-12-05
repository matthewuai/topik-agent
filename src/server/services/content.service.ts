import "server-only";
import type { Db } from "@/server/supabase-types";
import {
  getGrammarBySlug,
  getReadingPassage,
  listGrammar,
  listGrammarExercises,
  listPassageExercises,
  listReadingPassages,
  searchVocabulary,
} from "@/server/repositories/content.repository";
import { listAiGrammarLessons } from "@/server/repositories/ai-content.repository";
import { hasGrammarCard, listCardedGrammarIds } from "@/server/repositories/srs.repository";

export const browseVocabulary = searchVocabulary;
export { listReadingPassages };

export async function listGrammarWithProgress(db: Db, userId: string) {
  const [points, carded] = await Promise.all([listGrammar(db), listCardedGrammarIds(db, userId)]);
  return points.map((g) => ({ ...g, learned: carded.has(g.id) }));
}

/** First grammar point (in syllabus order) the learner has not added to review yet. */
export async function nextGrammarPoint(db: Db, userId: string) {
  const all = await listGrammarWithProgress(db, userId);
  return all.find((g) => !g.learned) ?? null;
}

export async function getGrammarLesson(db: Db, userId: string, slug: string) {
  const point = await getGrammarBySlug(db, slug);
  if (!point) return null;
  const [exercises, learned, aiLessons] = await Promise.all([
    listGrammarExercises(db, point.id),
    hasGrammarCard(db, userId, point.id),
    listAiGrammarLessons(db, point.id),
  ]);
  return { point, exercises, learned, aiLessons };
}

export async function getReadingExercise(db: Db, id: string) {
  const passage = await getReadingPassage(db, id);
  if (!passage) return null;
  return { passage, exercises: await listPassageExercises(db, id) };
}
