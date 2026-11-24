import { Skeleton } from "@/components/ui/skeleton";
export default function EditRequestLoading() {
  return <main className="space-y-6"><h1 className="text-3xl font-bold">Edit request</h1>
    <div role="status"><span className="sr-only">Loading request for editing</span>
      <div aria-hidden="true" className="grid gap-5 rounded-2xl border p-6 sm:grid-cols-2">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
    </div>
  </main>;
}
