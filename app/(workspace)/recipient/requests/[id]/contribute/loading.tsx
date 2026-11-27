import { Skeleton } from "@/components/ui/skeleton";
export default function ContributeLoading() {
  return <div role="status"><span className="sr-only">Loading contribution form</span><div aria-hidden="true" className="space-y-6">
    <Skeleton className="h-5 w-40" /><Skeleton className="h-12 w-2/3" /><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" />
  </div></div>;
}
