import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <LoadingSkeleton />
    </main>
  );
}
