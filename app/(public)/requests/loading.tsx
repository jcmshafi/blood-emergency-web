import { TableSkeleton } from "@/components/shared/loading-skeletons";

export default function RequestsLoading() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8 sm:py-16">
      <h1 className="text-4xl font-bold tracking-tight">Blood requests</h1>
      <TableSkeleton rows={6} />
    </main>
  );
}
