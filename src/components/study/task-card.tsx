import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Tables } from "@/types/database-helpers";

export async function TaskCard({ task, href }: { task: Tables<"daily_tasks">; href: string }) {
  const t = await getTranslations("today");
  const done = task.status === "done";
  return (
    <Link href={href} className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
    <Card className={done ? "opacity-70 transition-colors hover:bg-accent" : "transition-colors hover:bg-accent"}>
      <CardContent className="flex items-center gap-3">
        {done ? <CheckCircle2 className="size-5 text-primary" aria-hidden /> : <Circle className="size-5 text-muted-foreground" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{task.title}</p>
          <p className="text-sm text-muted-foreground">
            {t("minutes", { count: task.planned_minutes })} · {t(`status.${task.status}`)}
          </p>
        </div>
        <Badge variant="secondary">{t(`skill.${task.skill}`)}</Badge>
      </CardContent>
    </Card>
    </Link>
  );
}
