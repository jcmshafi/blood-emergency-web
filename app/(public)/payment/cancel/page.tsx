import type { Metadata } from "next";
import { OutcomePage } from "@/features/payments/outcome-page";
import type { PaymentSearchParams } from "@/features/payments/records";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Checkout cancelled or left",
  description: "The verified status of your transport contribution.",
  robots: { index: false, follow: false },
};

export default function PaymentCancelRoute({ searchParams }: { searchParams: Promise<PaymentSearchParams> }) {
  return <OutcomePage route="cancel" searchParams={searchParams} />;
}
