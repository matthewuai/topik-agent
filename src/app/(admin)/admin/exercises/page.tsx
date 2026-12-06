import { getTranslations } from "next-intl/server";
import { ExerciseForm } from "@/components/admin/exercise-form";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { topikLevels } from "@/schemas/profile";
import { requireAdmin } from "@/server/auth";
import { listAdminExercises } from "@/server/services/admin.service";
import { listAllAudio } from "@/server/services/listening.service";

export default async function AdminExercisesPage() {
  const { db } = await requireAdmin();
  const [exercises, audio] = await Promise.all([listAdminExercises(db), listAllAudio(db)]);
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader title={t("exercises")} description={t("exerciseRules")} />
      <section className="mb-8 rounded-xl border p-4">
        <ExerciseForm audio={audio.map((a) => ({ id: a.id, title: a.title }))} levels={topikLevels} />
      </section>
      <ul className="divide-y rounded-xl border text-sm">
        {exercises.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-4 py-2">
            <Badge variant="outline">{e.type}</Badge>
            <span className="min-w-0 flex-1 truncate" lang="ko">
              {String((e.prompt as { stem_ko?: string; text?: string }).stem_ko ?? (e.prompt as { text?: string }).text ?? "")}
            </span>
            <span className="text-xs text-muted-foreground">{e.skill} · {e.origin}</span>
            <Badge variant={e.status === "published" ? "default" : "secondary"}>{e.status}</Badge>
          </li>
        ))}
      </ul>
    </>
  );
}
