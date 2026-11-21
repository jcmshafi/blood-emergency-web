import { Skeleton } from "@/components/ui/skeleton";

export default function RequestsLoading() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="text-4xl font-bold tracking-tight">Blood requests</h1>
      <div role="status" aria-label="Loading blood requests">
        <span className="sr-only">Loading blood requests</span>
        <div aria-hidden="true">
          <div className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
            <Skeleton className="h-11 w-28" />
          </div>
          <Skeleton className="my-6 h-4 w-48" />
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="min-w-0 space-y-5 rounded-2xl border bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="size-16 rounded-2xl" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <div className="space-y-2 border-t pt-4">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
