import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type Notification = Tables<"notifications">;
export type PushSubscriptionRow = Tables<"push_subscriptions">;

/** Insert-once by (user_id, dedupe_key). Returns the row only when newly created. Service role. */
export async function insertNotificationOnce(
  admin: Db,
  row: Pick<Notification, "user_id" | "kind" | "title" | "body" | "link" | "dedupe_key">,
): Promise<Notification | null> {
  const { data, error } = await admin
    .from("notifications")
    .upsert(row, { onConflict: "user_id,dedupe_key", ignoreDuplicates: true })
    .select("*");
  if (error) throw error;
  return data[0] ?? null;
}

export async function markPushed(admin: Db, userId: string, id: string) {
  const { error } = await admin.from("notifications").update({ pushed_at: new Date().toISOString() }).eq("user_id", userId).eq("id", id);
  if (error) throw error;
}

export async function listNotifications(db: Db, userId: string, limit = 50): Promise<Notification[]> {
  const { data, error } = await db.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data;
}

export async function countUnread(db: Db, userId: string): Promise<number> {
  const { count, error } = await db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function markAllRead(db: Db, userId: string) {
  const { error } = await db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
  if (error) throw error;
}

export async function listPushSubscriptions(admin: Db, userId: string): Promise<PushSubscriptionRow[]> {
  const { data, error } = await admin.from("push_subscriptions").select("*").eq("user_id", userId);
  if (error) throw error;
  return data;
}

export async function deletePushSubscription(admin: Db, userId: string, endpoint: string) {
  const { error } = await admin.from("push_subscriptions").delete().eq("user_id", userId).eq("endpoint", endpoint);
  if (error) throw error;
}

export async function upsertPushSubscription(db: Db, row: Pick<PushSubscriptionRow, "user_id" | "endpoint" | "p256dh" | "auth" | "user_agent">) {
  const { error } = await db.from("push_subscriptions").upsert(row, { onConflict: "endpoint" });
  if (error) throw error;
}
