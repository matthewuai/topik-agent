import { getTranslations } from "next-intl/server";
import { GksFactForm } from "@/components/admin/gks-fact-form";
import { gksFactStatusAction } from "@/components/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/server/auth";
import { listFacts } from "@/server/services/gks.service";

export default async function AdminGksPage() {
  const { db } = await requireAdmin();
  const facts = await listFacts(db, { publishedOnly: false });
  const t = await getTranslations("admin");
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold">{t("gks")}</h1>
        <p className="text-sm text-muted-foreground">{t("gksRules")}</p>
        <GksFactForm />
      </section>
      <ul className="divide-y rounded-xl border">
        {facts.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <Badge variant={f.status === "published" ? "default" : "outline"}>{f.status}</Badge>
            <span className="tabular-nums text-muted-foreground">{f.fact_date ?? "—"}</span>
            <span className="min-w-0 flex-1">{f.title_vi}</span>
            <a href={f.source_url} target="_blank" rel="noreferrer noopener" className="text-xs underline">{t("sourceUrl")}</a>
            <form action={gksFactStatusAction} className="flex gap-1">
              <input type="hidden" name="id" value={f.id} />
              {f.status !== "published" ? <Button name="op" value="publish" size="sm" variant="outline">{t("verifyPublish")}</Button> : null}
              {f.status !== "archived" ? <Button name="op" value="archive" size="sm" variant="ghost">{t("archive")}</Button> : null}
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
