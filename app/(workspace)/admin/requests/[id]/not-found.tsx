import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function AdminRequestNotFound() {
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-bold">Request unavailable</h1>
      <p>This request may have been removed.</p>
      <Link href="/admin/requests" className={buttonVariants({ variant: "outline" })}>
        Back to Blood requests
      </Link>
    </main>
  );
}
