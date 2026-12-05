import "server-only";
import { z } from "zod";

// Secrets: server only. ANTHROPIC_API_KEY is optional because AI runs in manual mode
// (Claude Pro copy-paste) until the user decides otherwise.
const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  CRON_SECRET: z.string().min(32),
  ANTHROPIC_API_KEY: z.string().startsWith("sk-ant-").optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

export function serverEnv(): ServerEnv {
  return serverSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || undefined,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || undefined,
  });
}

/** Only what the service-role client needs, so grading works before cron secrets exist. */
export function adminEnv(): Pick<ServerEnv, "SUPABASE_SERVICE_ROLE_KEY"> {
  return serverSchema.pick({ SUPABASE_SERVICE_ROLE_KEY: true }).parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
}
