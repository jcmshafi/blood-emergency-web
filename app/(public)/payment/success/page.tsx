import type { Metadata } from "next";
import { OutcomePage } from "@/features/payments/outcome-page";
import type { PaymentSearchParams } from "@/features/payments/records";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Payment status",
  description: "The verified status of your transport contribution.",
  robots: { index: false, follow: false },
};

export default function PaymentSuccessRoute({ searchParams }: { searchParams: Promise<PaymentSearchParams> }) {
  return <OutcomePage route="success" searchParams={searchParams} />;
}
