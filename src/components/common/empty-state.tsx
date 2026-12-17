import type { ReactNode } from "react";
import { Pup } from "@/components/brand/pup";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 clay rounded-3xl bg-card p-10 text-center">
      <Pup className="h-20 w-24" pose="sleep" />
      <p className="font-extrabold">{title}</p>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}
