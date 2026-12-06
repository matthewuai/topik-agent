import "server-only";

/** Which production settings are present (booleans only: values never leave the server). */
export function configStatus() {
  const has = (k: string, min = 1) => (process.env[k]?.length ?? 0) >= min;
  return {
    serviceRole: has("SUPABASE_SERVICE_ROLE_KEY", 20),
    cronSecret: has("CRON_SECRET", 32),
    vapidPublic: has("NEXT_PUBLIC_VAPID_PUBLIC_KEY", 40),
    vapidPrivate: has("VAPID_PRIVATE_KEY", 20),
    vapidSubject: has("VAPID_SUBJECT"),
  };
}
export type ConfigStatus = ReturnType<typeof configStatus>;
