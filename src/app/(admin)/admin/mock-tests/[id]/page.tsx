import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { addMockItemAction, publishMockTestAction } from "@/components/admin/actions";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/server/auth";
import { getMockTest, listAdminExercises, listMockItems } from "@/server/services/admin.service";

export default async function AdminMockTestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireAdmin();
  const test = await getMockTest(db, id);
  if (!test) notFound();
  const [items, exercises] = await Promise.all([listMockItems(db, id), listAdminExercises(db)]);
  const usable = exercises.filter((e) => ["listening", "reading", "writing"].includes(e.skill) && e.status === "published");
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader
        title={test.title}
        description={`${test.format.toUpperCase()} · ${test.status}`}
        actions={
          test.status !== "published" ? (
            <form action={publishMockTestAction}>
              <input type="hidden" name="id" value={test.id} />
              <Button type="submit" disabled={items.length === 0}>{t("publish")}</Button>
            </form>
          ) : undefined
        }
      />
      <ol className="mb-6 divide-y rounded-xl border text-sm">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 px-4 py-2">
            <Badge variant="outline">{i.section} {i.position}</Badge>
            <span className="flex-1 truncate" lang="ko">{String((i.exercises?.prompt as { stem_ko?: string; text?: string } | undefined)?.stem_ko ?? (i.exercises?.prompt as { text?: string } | undefined)?.text ?? "")}</span>
            <span>{i.points}</span>
          </li>
        ))}
      </ol>
      <form action={addMockItemAction} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="testId" value={test.id} />
        <select name="exerciseId" aria-label={t("exercise")} className="h-9 min-w-64 flex-1 rounded-md border border-input bg-transparent px-3 text-sm">
          {usable.map((e) => (
            <option key={e.id} value={e.id}>
              {e.skill} · {e.type} · {String((e.prompt as { stem_ko?: string; text?: string }).stem_ko ?? (e.prompt as { text?: string }).text ?? "").slice(0, 40)}
            </option>
          ))}
        </select>
        <Input name="points" type="number" step="0.5" defaultValue={2} className="w-24" aria-label={t("pointsField")} />
        <Button type="submit" variant="outline">{t("addItem")}</Button>
      </form>
    </>
  );
}
