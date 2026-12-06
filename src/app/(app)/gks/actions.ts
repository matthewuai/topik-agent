"use server";

import { revalidatePath } from "next/cache";
import { checklistItemSchema, uuidSchema } from "@/schemas/gks";
import { requireOnboardedUser } from "@/server/auth";
import { addCustomItem, addFactToChecklist, deleteChecklistItem, listFacts, setChecklistDone } from "@/server/services/gks.service";

export async function addFactAction(fd: FormData): Promise<void> {
  const { db, user } = await requireOnboardedUser();
  const id = uuidSchema.safeParse(fd.get("factId"));
  if (!id.success) return;
  const fact = (await listFacts(db, { publishedOnly: true })).find((f) => f.id === id.data);
  if (fact) await addFactToChecklist(db, user.id, fact);
  revalidatePath("/gks");
}

export async function addItemAction(fd: FormData): Promise<void> {
  const { db, user } = await requireOnboardedUser();
  const parsed = checklistItemSchema.safeParse({ title: fd.get("title") });
  if (!parsed.success) return;
  await addCustomItem(db, user.id, parsed.data.title);
  revalidatePath("/gks");
}

export async function toggleItemAction(fd: FormData): Promise<void> {
  const { db, user } = await requireOnboardedUser();
  const id = uuidSchema.safeParse(fd.get("id"));
  if (!id.success) return;
  await setChecklistDone(db, user.id, id.data, fd.get("done") === "1");
  revalidatePath("/gks");
}

export async function deleteItemAction(fd: FormData): Promise<void> {
  const { db, user } = await requireOnboardedUser();
  const id = uuidSchema.safeParse(fd.get("id"));
  if (!id.success) return;
  await deleteChecklistItem(db, user.id, id.data);
  revalidatePath("/gks");
}
