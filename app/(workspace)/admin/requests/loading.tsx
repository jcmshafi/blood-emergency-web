import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Blood requests</h1>
      <div role="status" aria-label="Loading requests">
        <span className="sr-only">Loading requests</span>
        <div aria-hidden="true" className="space-y-6">
          <Skeleton className="h-48" />
          <div className="grid gap-5 lg:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
