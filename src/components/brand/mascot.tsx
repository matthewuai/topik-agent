import { cn } from "@/lib/utils";
import { PupFace } from "./pup";

/** Logo mark (Bam's face on a butter disc) + wordmark used in the app shell. */
export function Logo({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-lg font-black", className)}>
      <PupFace className="size-9" />
      {name}
    </span>
  );
}
