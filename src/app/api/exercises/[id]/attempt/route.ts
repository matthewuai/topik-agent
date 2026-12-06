import { NextResponse } from "next/server";
import { attemptRequestSchema, idParamSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { submitAttempt } from "@/server/services/exercise.service";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const body = await parseJson(req, attemptRequestSchema);
  if (!body.success) return badRequest(body.issues);
  const out = await submitAttempt(ctx.db, ctx.user.id, p.data.id, body.data.response, {
    sessionId: body.data.sessionId,
    timeSpentSec: body.data.timeSpentSec,
  });
  if (!out.ok) return out.reason === "not_found" ? notFound() : NextResponse.json({ error: out.reason }, { status: 409 });
  return NextResponse.json(out);
}
