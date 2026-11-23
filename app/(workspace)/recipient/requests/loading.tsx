import { Skeleton } from "@/components/ui/skeleton";
export default function OwnedRequestsLoading() {
  return <main className="space-y-6"><h1 className="text-3xl font-bold">My requests</h1>
    <div role="status" aria-label="Loading your requests"><span className="sr-only">Loading your requests</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-32" />)}</div>
        <Skeleton className="h-48" />
        <div className="grid gap-5 lg:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}</div>
      </div>
    </div>
  </main>;
}
