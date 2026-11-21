import { TableSkeleton } from "@/components/shared/loading-skeletons";
export default function RequestDetailLoading() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-bold">Request details</h1>
      <TableSkeleton rows={4} />
    </main>
  );
}
