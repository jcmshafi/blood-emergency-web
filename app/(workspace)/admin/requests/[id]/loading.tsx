import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Request details</h1>
      <div role="status" aria-label="Loading request details">
        <span className="sr-only">Loading request details</span>
        <div aria-hidden="true" className="space-y-6">
          <Skeleton className="h-12 w-2/3" />
          <div className="grid gap-6 xl:grid-cols-2">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        </div>
      </div>
    </main>
  );
}
