import { NextResponse } from "next/server";
import { z } from "zod";
import { manualResultSchema } from "@/schemas/ai";
import { badRequest, notFound, parseJson, routeUser, unauthorized } from "@/server/route-helpers";
import { submitManualResult } from "@/server/services/ai-jobs.service";

const params = z.object({ runId: z.uuid() });

/** Pasted JSON from claude.ai → same Zod + validate() → persist path as API output. */
export async function POST(req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const user = await routeUser();
  if (!user) return unauthorized();
  const p = params.safeParse(await ctx.params);
  if (!p.success) return badRequest(p.error.issues);
  const body = await parseJson(req, manualResultSchema);
  if (!body.success) return badRequest(body.issues);
  const out = await submitManualResult(user.db, user.user.id, p.data.runId, body.data.text);
  if (out.ok) return NextResponse.json({ ok: true });
  if (!("errors" in out)) return out.error === "not_found" ? notFound() : NextResponse.json({ error: out.error }, { status: 409 });
  return NextResponse.json({ error: "invalid_output", errors: out.errors, repairPrompt: out.repairPrompt, final: out.final }, { status: 422 });
}
