"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audioFormSchema, exerciseFormSchema, mockTestFormSchema } from "@/schemas/exercise";
import { requireAdmin } from "@/server/auth";
import { addMockItem, createExercise, createMockTest, exerciseProblems, publishMockTest } from "@/server/services/admin.service";
import { publishAudio, registerAudio } from "@/server/services/listening.service";
import { gksFactFormSchema } from "@/schemas/gks";
import { archiveFact, createFact, verifyAndPublishFact } from "@/server/services/gks.service";
import { notify } from "@/server/services/notification.service";

export type AdminState = { status: "idle" | "ok" | "error"; message?: string };
const strings = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

export async function registerAudioAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const { db } = await requireAdmin();
  const parsed = audioFormSchema.safeParse(strings(fd));
  if (!parsed.success) return { status: "error", message: parsed.error.issues.map((i) => i.path.join(".")).join(", ") };
  try {
    await registerAudio(db, parsed.data);
  } catch (e) {
    return { status: "error", message: (e as Error).message };
  }
  revalidatePath("/admin/audio");
  return { status: "ok" };
}

export async function publishAudioAction(fd: FormData): Promise<void> {
  const { db, user } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const r = await publishAudio(db, user.id, id);
  revalidatePath("/admin/audio");
  if (!r.ok) redirect(`/admin/audio?error=${r.reason}`);
}

export async function createExerciseAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const { db, user } = await requireAdmin();
  const parsed = exerciseFormSchema.safeParse(strings(fd));
  if (!parsed.success) return { status: "error", message: parsed.error.issues.map((i) => i.path.join(".")).join(", ") };
  const problems = exerciseProblems(parsed.data);
  if (problems.length) return { status: "error", message: problems.join(", ") };
  try {
    await createExercise(db, user.id, parsed.data);
  } catch (e) {
    return { status: "error", message: (e as Error).message };
  }
  revalidatePath("/admin/exercises");
  return { status: "ok" };
}

export async function createMockTestAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const { db } = await requireAdmin();
  const parsed = mockTestFormSchema.safeParse(strings(fd));
  if (!parsed.success) return { status: "error", message: parsed.error.issues.map((i) => i.path.join(".")).join(", ") };
  const test = await createMockTest(db, parsed.data);
  redirect(`/admin/mock-tests/${test.id}`);
}

export async function addMockItemAction(fd: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const testId = String(fd.get("testId") ?? "");
  const exerciseId = String(fd.get("exerciseId") ?? "");
  const points = Number(fd.get("points") ?? 0);
  if (!/^[0-9a-f-]{36}$/i.test(testId) || !/^[0-9a-f-]{36}$/i.test(exerciseId) || !(points > 0 && points <= 100)) return;
  await addMockItem(db, testId, exerciseId, points);
  revalidatePath(`/admin/mock-tests/${testId}`);
}

export async function publishMockTestAction(fd: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await publishMockTest(db, id);
  revalidatePath(`/admin/mock-tests/${id}`);
}

export async function createGksFactAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const { db } = await requireAdmin();
  const parsed = gksFactFormSchema.safeParse(strings(fd));
  if (!parsed.success) return { status: "error", message: parsed.error.issues.map((i) => i.path.join(".")).join(", ") };
  try {
    await createFact(db, parsed.data);
  } catch (e) {
    return { status: "error", message: (e as Error).message };
  }
  revalidatePath("/admin/gks");
  revalidatePath("/gks");
  return { status: "ok" };
}

export async function gksFactStatusAction(fd: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  if (fd.get("op") === "publish") await verifyAndPublishFact(db, id);
  else await archiveFact(db, id);
  revalidatePath("/admin/gks");
  revalidatePath("/gks");
}

export async function testNotificationAction(): Promise<void> {
  const { user } = await requireAdmin();
  await notify(user.id, "daily_reminder", `test:${Date.now()}`, { body: "Thông báo thử từ trang Cài đặt hệ thống.", link: "/admin/setup" });
  redirect("/notifications");
}
