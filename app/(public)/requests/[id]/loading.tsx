import { Skeleton } from "@/components/ui/skeleton";
export default function RequestDetailLoading() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="text-3xl font-bold">Request details</h1>
      <div role="status" aria-label="Loading request details">
        <span className="sr-only">Loading request details</span>
        <div aria-hidden="true" className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-w-0 rounded-3xl border bg-card p-6 sm:p-9">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-4 h-10 w-3/4" />
            <div className="mt-5 flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="mt-8 grid gap-6 border-t pt-6 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-3/4" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-3xl border bg-muted/40 p-6 sm:p-8">
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </div>
    </main>
  );
}
