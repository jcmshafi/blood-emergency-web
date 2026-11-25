import { Skeleton } from "@/components/ui/skeleton";

export default function DonorProfileLoading() {
  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-bold">Profile &amp; availability</h1>
      <div role="status" aria-label="Loading your profile">
        <span className="sr-only">Loading your profile</span>
        <div aria-hidden="true" className="space-y-6">
          <Skeleton className="h-28" />
          <Skeleton className="h-64" />
        </div>
      </div>
    </main>
  );
}
