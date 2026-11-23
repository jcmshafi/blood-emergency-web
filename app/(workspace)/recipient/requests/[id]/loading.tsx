import { Skeleton } from "@/components/ui/skeleton";
export default function OwnerRequestLoading() {
  return <div role="status"><span className="sr-only">Loading your request details</span><div aria-hidden="true" className="space-y-7">
    <Skeleton className="h-5 w-40" /><Skeleton className="h-12 w-2/3" />
    <div className="grid gap-6 xl:grid-cols-2">{[0, 1].map(i => <Skeleton key={i} className="h-80 rounded-2xl" />)}</div>
    <Skeleton className="h-8 w-52" /><Skeleton className="h-40 rounded-2xl" />
  </div></div>;
}
