import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Signed-in user's id from a verified JWT. getClaims() checks the signature locally
 * (cached JWKS) instead of calling the Auth server like getUser() does, which saves a
 * network round trip on every request. RLS still enforces access in Postgres.
 * Returns null when signed out or the token is invalid.
 */
export async function currentUserId(db: Pick<SupabaseClient, "auth">): Promise<{ id: string } | null> {
  const { data, error } = await db.auth.getClaims();
  const sub = data?.claims.sub;
  return !error && typeof sub === "string" && sub ? { id: sub } : null;
}
