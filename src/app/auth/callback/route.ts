import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/schemas/profile";

const querySchema = z.object({
  code: z.string().min(1).optional(),
  token_hash: z.string().min(1).optional(),
  type: z.enum(["magiclink", "email", "signup", "recovery", "invite", "email_change"]).optional(),
  next: z.string().optional(),
});

// Magic-link / OAuth landing: exchanges the PKCE code (or verifies a token hash) for a session cookie.
export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const fail = NextResponse.redirect(new URL("/login?error=callback", request.url));
  if (!parsed.success) return fail;

  const { code, token_hash, type, next } = parsed.data;
  const db = await createClient();
  let ok = false;
  if (code) {
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  } else if (token_hash && type) {
    ok = !(await db.auth.verifyOtp({ token_hash, type })).error;
  }
  if (!ok) return fail;
  return NextResponse.redirect(new URL(safeNextPath(next), request.url));
}
