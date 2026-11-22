import { StatCardSkeleton, TableSkeleton } from "@/components/shared/loading-skeletons";
export default function RecipientLoading() {
  return <main className="space-y-6">
    <h1 className="text-3xl font-bold">Recipient overview</h1>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 5 }, (_, index) => <StatCardSkeleton key={index} />)}</div>
    <TableSkeleton rows={3} />
  </main>;
}
