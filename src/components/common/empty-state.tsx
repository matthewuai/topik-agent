import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/mascot";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 clay rounded-3xl bg-card p-10 text-center">
      <Mascot className="size-20" mood="calm" />
      <p className="font-extrabold">{title}</p>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}
