import { NextResponse } from "next/server";
import { pushSubscribeSchema, pushUnsubscribeSchema } from "@/schemas/push";
import { badRequest, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { removeSubscription, saveSubscription } from "@/server/services/notification.service";

export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, pushSubscribeSchema);
  if (!body.success) return badRequest(body.issues);
  await saveSubscription(ctx.db, ctx.user.id, {
    endpoint: body.data.endpoint,
    p256dh: body.data.keys.p256dh,
    auth: body.data.keys.auth,
    userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, pushUnsubscribeSchema);
  if (!body.success) return badRequest(body.issues);
  await removeSubscription(ctx.db, ctx.user.id, body.data.endpoint);
  return NextResponse.json({ ok: true });
}
