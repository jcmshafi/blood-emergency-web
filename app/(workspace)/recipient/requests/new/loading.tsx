import { Skeleton } from "@/components/ui/skeleton";
export default function NewRequestLoading() {
  return <main className="space-y-6"><h1 className="text-3xl font-bold">Create blood request</h1>
    <div role="status"><span className="sr-only">Loading request form</span><div aria-hidden="true" className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-12" />)}</div>
      <div className="grid gap-5 rounded-2xl border p-6 sm:grid-cols-2">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div>
    </div></div>
  </main>;
}
