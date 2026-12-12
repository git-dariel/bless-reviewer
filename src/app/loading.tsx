import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div aria-label="Loading sample screen" aria-busy="true">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="mt-4 h-10 w-3/5" />
      <Skeleton className="mt-3 h-5 w-4/5" />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
