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
