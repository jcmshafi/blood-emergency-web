import { Skeleton } from "@/components/ui/skeleton";
export default function PaymentsLoading() {
  return <main className="space-y-6"><h1 className="text-3xl font-bold">Payments</h1>
    <div role="status"><span className="sr-only">Loading your payments</span>
      <div aria-hidden="true" className="space-y-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
    </div>
  </main>;
}
