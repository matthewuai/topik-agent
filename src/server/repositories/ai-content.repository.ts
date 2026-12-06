import "server-only";
import type { Db, Tables } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";

// Writes of AI output after validation. All use the service-role client (`admin`) because these
// tables are admin/server-written; every row carries the producing agent_run_id.

type Level = Tables<"exercises">["level"];

export async function insertPersonalMcqs(
  admin: Db,
  rows: {
    owner_id: string;
    agent_run_id: string;
    skill: "grammar" | "reading";
    level: Level;
    lesson_id?: string | null;
    passage_id?: string | null;
    items: { stem_ko: string; stem_vi?: string; options: string[]; answerIndex: number; explanation_vi: string }[];
  },
): Promise<void> {
  const { error } = await admin.from("exercises").insert(
    rows.items.map((q) => ({
      type: "mcq" as const,
      skill: rows.skill,
      level: rows.level,
      lesson_id: rows.lesson_id ?? null,
      passage_id: rows.passage_id ?? null,
      prompt: asJson({ stem_ko: q.stem_ko, stem_vi: q.stem_vi, options: q.options }),
      answer_key: asJson({ correct: [q.answerIndex] }),
      explanation: asJson({ vi: q.explanation_vi }),
      points: 2,
      origin: "ai_generated" as const,
      owner_id: rows.owner_id,
      status: "published" as const,
      agent_run_id: rows.agent_run_id,
    })),
  );
  if (error) throw error;
}

export async function insertAiGrammarLesson(
  admin: Db,
  row: { slug: string; level: Level; title_ko: string; title_vi: string; body: unknown; agent_run_id: string; grammar_id: string },
): Promise<string> {
  const { grammar_id, ...lesson } = row;
  const { data, error } = await admin
    .from("lessons")
    .insert({ ...lesson, body: asJson(lesson.body), skill: "grammar", origin: "ai_generated", status: "published" })
    .select("id")
    .single();
  if (error) throw error;
  const { error: e2 } = await admin.from("lesson_grammar").insert({ lesson_id: data.id, grammar_id });
  if (e2) throw e2;
  return data.id;
}

export async function listAiGrammarLessons(db: Db, grammarId: string) {
  const { data: links, error } = await db.from("lesson_grammar").select("lesson_id").eq("grammar_id", grammarId);
  if (error) throw error;
  const ids = links.map((l) => l.lesson_id).filter((v): v is string => v !== null);
  if (!ids.length) return [];
  const { data, error: e2 } = await db
    .from("lessons")
    .select("*")
    .in("id", ids)
    .eq("origin", "ai_generated")
    .order("created_at", { ascending: false });
  if (e2) throw e2;
  return data;
}

export async function insertAiPassage(
  admin: Db,
  row: { level: Level; title: string; text_ko: string; agent_run_id: string },
): Promise<string> {
  const { data, error } = await admin
    .from("reading_passages")
    .insert({ ...row, origin: "ai_generated", rights_status: "personal_use", status: "published", source_name: "AI (Claude) — luyện tập" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function enrichVocabulary(
  admin: Db,
  item: { id: string; meaning_vi: string; hanja: string | null; examples: unknown; extra: unknown },
): Promise<void> {
  const { data: cur, error: e1 } = await admin.from("vocabulary").select("tags, hanja").eq("id", item.id).single();
  if (e1) throw e1;
  const tags = Array.from(new Set([...(cur.tags ?? []), "ai_enriched"]));
  const { error } = await admin
    .from("vocabulary")
    .update({ examples: asJson(item.examples), hanja: cur.hanja ?? item.hanja, tags })
    .eq("id", item.id);
  if (error) throw error;
}
