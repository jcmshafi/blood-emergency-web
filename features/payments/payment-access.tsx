import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function PaymentAccessChanged() {
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-bold">Account access unavailable</h1>
      <p>Your access has changed. Return to login to continue.</p>
      <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
    </main>
  );
}
