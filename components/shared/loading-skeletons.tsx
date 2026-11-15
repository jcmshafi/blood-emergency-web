import { Skeleton } from "@/components/ui/skeleton";

export function StatCardSkeleton() {
  return (
    <div role="status" className="rounded-lg border bg-card p-5 sm:p-6">
      <span className="sr-only">Loading statistic</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-4 h-9 w-20" />
      <Skeleton className="mt-3 h-4 w-40 max-w-full" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      role="status"
      className="overflow-hidden rounded-lg border bg-card p-4"
    >
      <span className="sr-only">Loading records</span>
      <Skeleton className="mb-5 h-5 w-40" />
      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="grid grid-cols-3 gap-4">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
