import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { currentUserId } from "@/lib/supabase/claims";

export async function routeUser() {
  const db = await createClient();
  const user = await currentUserId(db);
  return user ? { db, user } : null;
}

export const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
export const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });
export const badRequest = (issues?: unknown) => NextResponse.json({ error: "invalid_input", issues }, { status: 400 });

/** Parses a JSON body with Zod; returns null data on malformed JSON or schema errors. */
export async function parseJson<T extends z.ZodType>(req: Request, schema: T) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { success: false as const, issues: "malformed json" };
  }
  const r = schema.safeParse(body);
  return r.success ? { success: true as const, data: r.data as z.infer<T> } : { success: false as const, issues: r.error.issues };
}
