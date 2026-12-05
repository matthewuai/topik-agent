import { NextResponse } from "next/server";
import { idParamSchema } from "@/schemas/study";
import { badRequest, notFound, routeUser, unauthorized } from "@/server/route-helpers";
import { startAttempt } from "@/server/services/mock.service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const attempt = await startAttempt(ctx.db, ctx.user.id, p.data.id);
  return attempt ? NextResponse.json({ attemptId: attempt.id }, { status: 201 }) : notFound();
}
