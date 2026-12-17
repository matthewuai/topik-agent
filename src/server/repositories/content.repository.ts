import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import type { Database } from "@/types/database";

export type Vocabulary = Tables<"vocabulary">;
export type GrammarPoint = Tables<"grammar_points">;
export type ReadingPassage = Tables<"reading_passages">;
/** Exercise as learners may see it: no answer_key / explanation (column grants hide them). */
export type PublicExercise = Pick<
  Tables<"exercises">,
  "id" | "type" | "skill" | "level" | "topik_question_no" | "prompt" | "points" | "passage_id" | "lesson_id" | "audio_id" | "origin"
>;
const EXERCISE_COLUMNS = "id, type, skill, level, topik_question_no, prompt, points, passage_id, lesson_id, audio_id, origin";

const LEVEL_ORDER = ["topik1_1", "topik1_2", "topik2_3", "topik2_4", "topik2_5", "topik2_6"] as const;
export function levelsUpTo(level: string): string[] {
  const i = LEVEL_ORDER.indexOf(level as (typeof LEVEL_ORDER)[number]);
  return LEVEL_ORDER.slice(0, i < 0 ? 1 : i + 1);
}

export async function searchVocabulary(db: Db, opts: { q?: string; level?: string; limit: number; offset: number }) {
  let query = db.from("vocabulary").select("*", { count: "exact" }).eq("status", "published");
  if (opts.level) query = query.eq("level", opts.level as Vocabulary["level"]);
  if (opts.q) {
    const q = opts.q.replace(/[%,()]/g, " ").trim();
    if (q) query = query.or(`word.ilike.%${q}%,meaning_vi.ilike.%${q}%,meaning_en.ilike.%${q}%`);
  }
  const { data, error, count } = await query
    .order("level")
    .order("frequency_rank", { ascending: true, nullsFirst: false })
    .range(opts.offset, opts.offset + opts.limit - 1);
  if (error) throw error;
  return { items: data, total: count ?? 0 };
}

/** Published words up to `maxLevel`, most frequent first. */
export async function listVocabularyForLearning(db: Db, maxLevel: string): Promise<Vocabulary[]> {
  const { data, error } = await db
    .from("vocabulary")
    .select("*")
    .eq("status", "published")
    .in("level", levelsUpTo(maxLevel) as Vocabulary["level"][])
    .order("level")
    .order("frequency_rank", { ascending: true, nullsFirst: false })
    .limit(5000);
  if (error) throw error;
  return data;
}

export async function getVocabularyByIds(db: Db, ids: string[]): Promise<Vocabulary[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db.from("vocabulary").select("*").in("id", ids);
  if (error) throw error;
  return data;
}

export async function listGrammar(db: Db): Promise<GrammarPoint[]> {
  const { data, error } = await db.from("grammar_points").select("*").eq("status", "published").order("level").order("sequence");
  if (error) throw error;
  return data;
}

export async function getGrammarBySlug(db: Db, slug: string): Promise<GrammarPoint | null> {
  const { data, error } = await db.from("grammar_points").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw error;
  return data;
}

export async function listGrammarExercises(db: Db, grammarId: string): Promise<PublicExercise[]> {
  const { data: links, error } = await db.from("lesson_grammar").select("lesson_id").eq("grammar_id", grammarId);
  if (error) throw error;
  const lessonIds = links.map((l) => l.lesson_id).filter((v): v is string => v !== null);
  if (lessonIds.length === 0) return [];
  const { data, error: e2 } = await db.from("exercises").select(EXERCISE_COLUMNS).in("lesson_id", lessonIds).eq("skill", "grammar");
  if (e2) throw e2;
  return data as PublicExercise[];
}

export async function listReadingPassages(db: Db): Promise<ReadingPassage[]> {
  const { data, error } = await db.from("reading_passages").select("*").eq("status", "published").order("level").order("created_at");
  if (error) throw error;
  return data;
}

export async function getReadingPassage(db: Db, id: string): Promise<ReadingPassage | null> {
  const { data, error } = await db.from("reading_passages").select("*").eq("id", id).eq("status", "published").maybeSingle();
  if (error) throw error;
  return data;
}

export async function listPassageExercises(db: Db, passageId: string): Promise<PublicExercise[]> {
  const { data, error } = await db.from("exercises").select(EXERCISE_COLUMNS).eq("passage_id", passageId).order("created_at");
  if (error) throw error;
  return data as PublicExercise[];
}

export async function getGrammarById(db: Db, id: string): Promise<GrammarPoint | null> {
  const { data, error } = await db.from("grammar_points").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listAudioExercises(db: Db, audioId: string): Promise<PublicExercise[]> {
  const { data, error } = await db.from("exercises").select(EXERCISE_COLUMNS).eq("audio_id", audioId).order("topik_question_no").order("created_at");
  if (error) throw error;
  return data as PublicExercise[];
}

export async function listExercisesForAdmin(db: Db, skill?: string) {
  let q = db.from("exercises").select(EXERCISE_COLUMNS + ", status");
  if (skill) q = q.eq("skill", skill as PublicExercise["skill"]);
  const { data, error } = await q.is("owner_id", null).order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return data as unknown as (PublicExercise & { status: string })[];
}

export async function insertExercise(db: Db, row: Database["public"]["Tables"]["exercises"]["Insert"]) {
  const { data, error } = await db.from("exercises").insert(row).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function getPassagesByIds(db: Db, ids: string[]): Promise<ReadingPassage[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db.from("reading_passages").select("*").in("id", ids);
  if (error) throw error;
  return data;
}

/** The `n`-th published word (stable order) among `levels`, plus how many there are. */
export async function getVocabularyNth(db: Db, levels: string[], pick: (count: number) => number): Promise<Vocabulary | null> {
  const lv = levels as Vocabulary["level"][];
  const { count, error } = await db.from("vocabulary").select("id", { count: "exact", head: true }).eq("status", "published").in("level", lv);
  if (error) throw error;
  if (!count) return null;
  const n = pick(count);
  const { data, error: e2 } = await db
    .from("vocabulary")
    .select("*")
    .eq("status", "published")
    .in("level", lv)
    .order("level")
    .order("frequency_rank", { ascending: true, nullsFirst: false })
    .order("id")
    .range(n, n)
    .maybeSingle();
  if (e2) throw e2;
  return data;
}
