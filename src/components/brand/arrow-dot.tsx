import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Yellow circle with an arrow: the trailing mark on primary pill buttons. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span className={cn("-mr-2 flex size-6 items-center justify-center rounded-full bg-sun text-foreground", className)} aria-hidden>
      <ArrowRight className="size-3.5" strokeWidth={3} />
    </span>
  );
}
