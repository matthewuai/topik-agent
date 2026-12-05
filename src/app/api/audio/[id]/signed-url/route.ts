import { NextResponse } from "next/server";
import { idParamSchema } from "@/schemas/study";
import { badRequest, notFound, routeUser, unauthorized } from "@/server/route-helpers";
import { signedUrlFor } from "@/server/services/listening.service";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const p = idParamSchema.safeParse(await params);
  if (!p.success) return badRequest(p.error.issues);
  const url = await signedUrlFor(ctx.db, p.data.id);
  return url ? NextResponse.json({ url }, { headers: { "cache-control": "no-store" } }) : notFound();
}
