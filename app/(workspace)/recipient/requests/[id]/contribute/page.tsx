import type { Metadata } from "next";
import { ContributePage } from "@/features/payments/contribute-page";

export const metadata: Metadata = {
  title: "Contribute to transport support",
  description: "Pay an optional transport contribution through Stripe Checkout.",
  robots: { index: false, follow: false },
};

export default function RecipientContributeRoute({ params }: { params: Promise<{ id: string }> }) {
  return <ContributePage scope="recipient" params={params} />;
}
