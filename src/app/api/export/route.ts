import { NextResponse } from "next/server";
import { routeUser, unauthorized } from "@/server/route-helpers";
import { exportUserData } from "@/server/services/export.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const data = await exportUserData(ctx.db, ctx.user.id);
  const name = `topik-agent-${data.exported_at.slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" },
  });
}
