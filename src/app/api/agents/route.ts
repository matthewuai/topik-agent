import { NextResponse } from "next/server";
import { agentRequestSchema } from "@/schemas/ai";
import { loadProfile } from "@/server/services/profile.service";
import { badRequest, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { requestAgentTask } from "@/server/services/ai-requests.service";

/** Starts an AI task. In manual mode the response points to the inbox screen for that run. */
export async function POST(req: Request) {
  const ctx = await routeUser();
  if (!ctx) return unauthorized();
  const body = await parseJson(req, agentRequestSchema);
  if (!body.success) return badRequest(body.issues);
  const profile = await loadProfile(ctx.db, ctx.user.id);
  if (!profile) return unauthorized();
  const out = await requestAgentTask(ctx.db, ctx.user.id, profile, body.data);
  return out.ok ? NextResponse.json({ runId: out.runId }, { status: 201 }) : NextResponse.json({ error: out.reason }, { status: 409 });
}
