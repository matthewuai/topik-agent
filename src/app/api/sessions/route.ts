import { NextResponse } from "next/server";
import { startSessionSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { startSession } from "@/server/services/session.service";

export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, startSessionSchema);
  if (!body.success) return badRequest(body.issues);
  const s = await startSession(ctx.db, ctx.user.id, body.data.skill, body.data.dailyTaskId ?? null);
  return s ? NextResponse.json({ id: s.id, startedAt: s.started_at }, { status: 201 }) : notFound();
}
