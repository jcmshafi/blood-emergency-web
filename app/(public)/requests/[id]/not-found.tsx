import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function RequestNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <h1 className="text-3xl font-bold">Request not found</h1>
      <p className="mt-4 leading-7 text-muted-foreground">
        This request may have been removed, or the link may be incorrect.
      </p>
      <Link href="/requests" className={buttonVariants({ className: "mt-6" })}>
        Browse blood requests
      </Link>
    </main>
  );
}
