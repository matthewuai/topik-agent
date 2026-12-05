import { NextResponse } from "next/server";
import { reviewRequestSchema } from "@/schemas/study";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { rateCard } from "@/server/services/srs.service";

export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, reviewRequestSchema);
  if (!body.success) return badRequest(body.issues);
  const out = await rateCard(ctx.db, ctx.user.id, body.data.cardId, body.data.rating, body.data.mode);
  return out ? NextResponse.json(out) : notFound();
}
