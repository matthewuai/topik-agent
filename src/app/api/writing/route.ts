import { NextResponse } from "next/server";
import { writingSubmitSchema } from "@/schemas/ai";
import { loadProfile } from "@/server/services/profile.service";
import { badRequest, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { submitWriting } from "@/server/services/writing.service";

export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, writingSubmitSchema);
  if (!body.success) return badRequest(body.issues);
  const profile = await loadProfile(ctx.db, ctx.user.id);
  if (!profile) return unauthorized();
  const out = await submitWriting(ctx.db, ctx.user.id, profile, body.data);
  return NextResponse.json(out, { status: 201 });
}
