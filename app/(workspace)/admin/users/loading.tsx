import { TableSkeleton } from "@/components/shared/loading-skeletons";

export default function Loading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Users</h1>
      <div role="status" aria-label="Loading users">
        <span className="sr-only">Loading users</span>
        <div aria-hidden="true">
          <TableSkeleton rows={5} />
        </div>
      </div>
    </main>
  );
}
