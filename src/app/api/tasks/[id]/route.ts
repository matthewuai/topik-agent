import { NextResponse } from "next/server";
import { idParamSchema, taskStatusSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { updateTaskStatus } from "@/server/services/today.service";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const body = await parseJson(req, taskStatusSchema);
  if (!body.success) return badRequest(body.issues);
  const ok = await updateTaskStatus(ctx.db, ctx.user.id, p.data.id, body.data.status);
  return ok ? NextResponse.json({ ok: true }) : notFound();
}
