import { getTranslations } from "next-intl/server";
import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Tables } from "@/types/database-helpers";

export async function TaskCard({ task, action }: { task: Tables<"daily_tasks">; action?: React.ReactNode }) {
  const t = await getTranslations("today");
  const done = task.status === "done";
  return (
    <Card className={done ? "opacity-70" : undefined}>
      <CardContent className="flex items-center gap-3">
        {done ? <CheckCircle2 className="size-5 text-primary" aria-hidden /> : <Circle className="size-5 text-muted-foreground" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{task.title}</p>
          <p className="text-sm text-muted-foreground">
            {t("minutes", { count: task.planned_minutes })} · {t(`status.${task.status}`)}
          </p>
        </div>
        <Badge variant="secondary">{t(`skill.${task.skill}`)}</Badge>
        {action}
      </CardContent>
    </Card>
  );
}
