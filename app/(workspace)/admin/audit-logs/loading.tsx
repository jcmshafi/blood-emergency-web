import { TableSkeleton } from "@/components/shared/loading-skeletons";

export default function Loading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Audit logs</h1>
      <div role="status" aria-label="Loading audit logs">
        <span className="sr-only">Loading audit logs</span>
        <div aria-hidden="true">
          <TableSkeleton rows={5} />
        </div>
      </div>
    </main>
  );
}
