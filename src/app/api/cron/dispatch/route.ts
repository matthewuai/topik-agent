import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env.server";
import { dispatchAll } from "@/server/services/cron.service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = serverEnv().CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

// Called hourly by Supabase pg_cron (POST) and daily by Vercel Cron (GET) as a fallback.
async function handle(req: NextRequest) {
  let ok = false;
  try {
    ok = authorized(req);
  } catch {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const summary = await dispatchAll();
  return NextResponse.json(summary);
}

export const GET = handle;
export const POST = handle;
