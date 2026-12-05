import { NextResponse } from "next/server";
import { learnWordsSchema } from "@/schemas/study";
import { badRequest, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { addVocabularyCards } from "@/server/services/srs.service";

export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, learnWordsSchema);
  if (!body.success) return badRequest(body.issues);
  await addVocabularyCards(ctx.db, ctx.user.id, body.data.vocabularyIds);
  return NextResponse.json({ ok: true });
}
