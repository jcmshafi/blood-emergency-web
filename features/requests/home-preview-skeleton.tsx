import { Skeleton } from "@/components/ui/skeleton";

export function HomePreviewSkeleton() {
  return (
    <div role="status" aria-label="Loading recent open requests">
      <span className="sr-only">Loading recent open requests</span>
      <div aria-hidden="true" className="grid gap-5 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="min-w-0 rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="size-16 rounded-2xl" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-5 h-6 w-3/4" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            <div className="mt-5 space-y-2 border-t pt-4">
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <Skeleton className="my-4 h-4 w-1/2" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
