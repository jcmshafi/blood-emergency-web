import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
export default function OwnerRequestNotFound() {
  return <main className="space-y-4"><h1 className="text-3xl font-bold">Request unavailable</h1>
    <p>This request may have been removed, or you may not have access to it.</p>
    <Link href="/recipient/requests" className={buttonVariants({ variant: "outline" })}>Back to My requests</Link>
  </main>;
}
