import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { MockTestForm } from "@/components/admin/mock-test-form";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/server/auth";
import { listAllMockTests } from "@/server/services/admin.service";

export default async function AdminMockTestsPage() {
  const { db } = await requireAdmin();
  const tests = await listAllMockTests(db);
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader title={t("mockTests")} />
      <section className="mb-8 rounded-xl border p-4"><MockTestForm /></section>
      <ul className="divide-y rounded-xl border text-sm">
        {tests.map((m) => (
          <li key={m.id}>
            <Link href={`/admin/mock-tests/${m.id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-accent">
              <span className="flex-1">{m.title}</span>
              <Badge variant="outline">{m.format}</Badge>
              <Badge variant={m.status === "published" ? "default" : "secondary"}>{m.status}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
