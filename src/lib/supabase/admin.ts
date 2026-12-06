import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { adminEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";
import { noStoreFetch } from "./fetch";

// Service-role client: bypasses RLS. Only for cron, jobs, grading and admin code.
// Every query made with it MUST filter by user_id explicitly.
export function createAdminClient() {
  return createClient<Database>(publicEnv().NEXT_PUBLIC_SUPABASE_URL, adminEnv().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: noStoreFetch },
  });
}
