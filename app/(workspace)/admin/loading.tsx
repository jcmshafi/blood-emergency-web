import { StatCardSkeleton, TableSkeleton } from "@/components/shared/loading-skeletons";

export default function AdminLoading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Admin overview</h1>
      <div role="status" aria-label="Loading platform data">
        <span className="sr-only">Loading platform data</span>
        <div aria-hidden="true" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
          <TableSkeleton rows={3} />
        </div>
      </div>
    </main>
  );
}
