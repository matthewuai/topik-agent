import { NextResponse } from "next/server";
import { finishSessionSchema, idParamSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { finishSession } from "@/server/services/session.service";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const body = await parseJson(req, finishSessionSchema);
  if (!body.success) return badRequest(body.issues);
  const out = await finishSession(ctx.db, ctx.user.id, p.data.id, body.data.activeSeconds, body.data.completeTask, body.data.summary);
  return out ? NextResponse.json(out) : notFound();
}
