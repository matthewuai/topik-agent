import { NextResponse } from "next/server";
import { idParamSchema } from "@/schemas/study";
import { badRequest, routeUser, unauthorized } from "@/server/route-helpers";
import { addGrammarCard } from "@/server/services/srs.service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  await addGrammarCard(ctx.db, ctx.user.id, p.data.id);
  return NextResponse.json({ ok: true });
}
