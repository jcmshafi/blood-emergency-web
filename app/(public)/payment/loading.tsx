import { Skeleton } from "@/components/ui/skeleton";
export default function PaymentOutcomeLoading() {
  return <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
    <div role="status"><span className="sr-only">Checking your payment</span>
      <div aria-hidden="true" className="space-y-5"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-6 w-full" /><Skeleton className="h-56 w-full" /></div>
    </div>
  </main>;
}
