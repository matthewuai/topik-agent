import { NextResponse } from "next/server";
import { idParamSchema } from "@/schemas/study";
import { badRequest, notFound, routeUser, unauthorized } from "@/server/route-helpers";
import { loadProfile } from "@/server/services/profile.service";
import { submitAttempt } from "@/server/services/mock.service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const profile = await loadProfile(ctx.db, ctx.user.id);
  if (!profile) return unauthorized();
  const out = await submitAttempt(ctx.db, ctx.user.id, profile, p.data.id);
  return out ? NextResponse.json(out) : notFound();
}
