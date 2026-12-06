import { NextResponse } from "next/server";
import { answerRequestSchema } from "@/schemas/exercise";
import { idParamSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { saveAnswer } from "@/server/services/mock.service";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const body = await parseJson(req, answerRequestSchema);
  if (!body.success) return badRequest(body.issues);
  const r = await saveAnswer(ctx.db, ctx.user.id, p.data.id, body.data.itemId, body.data.response);
  if (r === "saved") return NextResponse.json({ ok: true });
  if (r === "not_found") return notFound();
  if (r === "invalid") return badRequest();
  return NextResponse.json({ error: "closed" }, { status: 409 });
}
