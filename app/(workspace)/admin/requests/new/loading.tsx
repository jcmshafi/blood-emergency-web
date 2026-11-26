import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Create blood request</h1>
      <div role="status" aria-label="Loading request form">
        <span className="sr-only">Loading request form</span>
        <div aria-hidden="true" className="space-y-6">
          <Skeleton className="h-12" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
