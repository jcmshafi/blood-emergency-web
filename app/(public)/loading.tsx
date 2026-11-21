import { Skeleton } from "@/components/ui/skeleton";
import { HomePreviewSkeleton } from "@/features/requests/home-preview-skeleton";

export default function PublicLoading() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
      <div role="status" aria-label="Loading page" className="mb-16">
        <span className="sr-only">Loading page</span>
        <div aria-hidden="true" className="space-y-5">
          <Skeleton className="h-12 w-full max-w-2xl" />
          <Skeleton className="h-12 w-3/4 max-w-xl" />
          <Skeleton className="h-6 w-full max-w-lg" />
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
      <HomePreviewSkeleton />
    </main>
  );
}
