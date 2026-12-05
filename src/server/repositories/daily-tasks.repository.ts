import "server-only";
import type { Db, Tables } from "@/server/supabase-types";

export type DailyTask = Tables<"daily_tasks">;

export async function listTasksForDate(db: Db, userId: string, date: string): Promise<DailyTask[]> {
  const { data, error } = await db
    .from("daily_tasks")
    .select("*")
    .eq("user_id", userId)
    .eq("task_date", date)
    .order("sort_order")
    .order("skill");
  if (error) throw error;
  return data;
}

export async function getTask(db: Db, userId: string, taskId: string): Promise<DailyTask | null> {
  const { data, error } = await db.from("daily_tasks").select("*").eq("user_id", userId).eq("id", taskId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function setTaskStatus(db: Db, userId: string, taskId: string, status: DailyTask["status"]): Promise<void> {
  const { error } = await db
    .from("daily_tasks")
    .update({ status, completed_at: status === "done" ? new Date().toISOString() : null })
    .eq("user_id", userId)
    .eq("id", taskId);
  if (error) throw error;
}
