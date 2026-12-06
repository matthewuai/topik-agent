"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth";
import { readAll } from "@/server/services/notification.service";

export async function markAllReadAction(): Promise<void> {
  const { db, user } = await requireUser();
  await readAll(db, user.id);
  revalidatePath("/", "layout");
}
