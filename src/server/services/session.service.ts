import "server-only";
import type { Db } from "@/server/supabase-types";
import { asJson } from "@/types/database-helpers";
import { getTask, setTaskStatus } from "@/server/repositories/daily-tasks.repository";
import { getSession, insertSession, updateSession, type StudySession } from "@/server/repositories/sessions.repository";

export async function startSession(db: Db, userId: string, skill: StudySession["skill"], dailyTaskId: string | null) {
  if (dailyTaskId) {
    const task = await getTask(db, userId, dailyTaskId);
    if (!task) return null;
    if (task.status === "pending") await setTaskStatus(db, userId, task.id, "in_progress");
  }
  return insertSession(db, { user_id: userId, skill, daily_task_id: dailyTaskId });
}

/** Active seconds can never exceed wall-clock time since the session started. */
export function clampActiveSeconds(startedAt: Date, now: Date, reported: number): number {
  const wall = Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000));
  return Math.max(0, Math.min(Math.floor(reported), wall));
}

export async function finishSession(
  db: Db,
  userId: string,
  sessionId: string,
  activeSeconds: number,
  completeTask: boolean,
  summary?: Record<string, unknown>,
  now = new Date(),
) {
  const s = await getSession(db, userId, sessionId);
  if (!s) return null;
  const active = clampActiveSeconds(new Date(s.started_at), now, activeSeconds);
  await updateSession(db, userId, sessionId, {
    ended_at: now.toISOString(),
    active_seconds: Math.max(s.active_seconds, active),
    ...(summary ? { summary: asJson(summary) } : {}),
  });
  if (completeTask && s.daily_task_id) await setTaskStatus(db, userId, s.daily_task_id, "done");
  return { activeSeconds: active };
}
