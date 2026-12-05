import { redirect } from "next/navigation";
import { requireOnboardedUser } from "@/server/auth";
import { nextGrammarPoint } from "@/server/services/content.service";

export default async function NextGrammarPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const { task } = await searchParams;
  const { db, user } = await requireOnboardedUser();
  const next = await nextGrammarPoint(db, user.id);
  const q = task && /^[0-9a-f-]{36}$/i.test(task) ? `?task=${task}` : "";
  redirect(next ? `/grammar/${next.slug}${q}` : `/grammar${q}`);
}
