import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/server/supabase-types";
import {
  countUnread,
  deletePushSubscription,
  insertNotificationOnce,
  listNotifications,
  listPushSubscriptions,
  markAllRead,
  markPushed,
  upsertPushSubscription,
} from "@/server/repositories/notifications.repository";

export type NotificationKind = "daily_reminder" | "review_due" | "feedback_ready" | "weekly_report" | "streak_risk" | "ai_task_ready";

// Vietnamese copy for system notifications (learner-facing text; UI strings stay in messages/).
const COPY: Record<NotificationKind, { title: string; body: string; link: string }> = {
  daily_reminder: { title: "Đến giờ học tiếng Hàn rồi!", body: "Bạn còn nhiệm vụ hôm nay chưa xong.", link: "/today" },
  review_due: { title: "Có thẻ cần ôn", body: "Ôn ngay để không quên từ vựng.", link: "/vocabulary/review" },
  streak_risk: { title: "Giữ chuỗi ngày học", body: "Hôm nay bạn chưa học phút nào. 10 phút thôi cũng được!", link: "/today" },
  ai_task_ready: { title: "Có tác vụ AI đang chờ", body: "Mở Hộp thư AI để chạy bằng Claude Pro.", link: "/ai" },
  weekly_report: { title: "Báo cáo tuần đã sẵn sàng", body: "Xem tiến độ và gợi ý cho tuần tới.", link: "/progress" },
  feedback_ready: { title: "Bài viết đã được chấm", body: "Xem điểm và phần sửa lỗi.", link: "/writing" },
};

function vapid(): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || "https://topik-agent.vercel.app" };
}

/** Creates the notification once (dedupe key) and pushes it to the learner's devices if Web Push is configured. */
export async function notify(userId: string, kind: NotificationKind, dedupeKey: string, override?: Partial<{ body: string; link: string }>) {
  const admin = createAdminClient();
  const copy = { ...COPY[kind], ...(override?.body ? { body: override.body } : {}), ...(override?.link ? { link: override.link } : {}) };
  const created = await insertNotificationOnce(admin, { user_id: userId, kind, title: copy.title, body: copy.body, link: copy.link, dedupe_key: dedupeKey });
  if (!created) return { created: false, pushed: 0 };
  const keys = vapid();
  if (!keys) return { created: true, pushed: 0 };
  setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
  let pushed = 0;
  for (const sub of await listPushSubscriptions(admin, userId)) {
    try {
      await sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: copy.title, body: copy.body, url: copy.link }),
        { TTL: 3600 },
      );
      pushed++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await deletePushSubscription(admin, userId, sub.endpoint);
    }
  }
  if (pushed) await markPushed(admin, userId, created.id);
  return { created: true, pushed };
}

export async function inbox(db: Db, userId: string) {
  return listNotifications(db, userId);
}
export const unreadCount = countUnread;
export const readAll = markAllRead;

export async function saveSubscription(db: Db, userId: string, sub: { endpoint: string; p256dh: string; auth: string; userAgent: string | null }) {
  await upsertPushSubscription(db, { user_id: userId, endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, user_agent: sub.userAgent });
}

export async function removeSubscription(db: Db, userId: string, endpoint: string) {
  await deletePushSubscription(db, userId, endpoint);
}
