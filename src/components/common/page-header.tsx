import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">{title}</h1>
        {description ? <p className="mt-1 font-semibold text-muted-foreground">{description}</p> : null}
      </div>
      {actions}
    </header>
  );
}
