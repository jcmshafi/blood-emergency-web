import type { Metadata } from "next";
import Link from "next/link";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { PaymentAccessChanged } from "@/features/payments/payment-access";
import { PendingPaymentActions } from "@/features/payments/payment-actions";
import { readPayment } from "@/features/payments/payment-read.server";
import { PaymentSummary } from "@/features/payments/payment-summary";
import { paymentsBasePath } from "@/features/payments/records";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Payment details",
  description: "The verified record of a transport contribution.",
  robots: { index: false, follow: false },
};

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const returnTo = `${paymentsBasePath}/${encodeURIComponent(id)}`;
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <PaymentAccessChanged />;
  const result = await readPayment(id);
  if (result.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  const back = <Link href={paymentsBasePath} className="text-sm font-semibold text-primary underline underline-offset-4">Back to payments</Link>;
  if (result.state === "unavailable") {
    return <main className="space-y-4">{back}<h1 className="text-3xl font-bold">Payment unavailable</h1><p className="text-muted-foreground">This payment does not exist or does not belong to your account.</p></main>;
  }
  const { payment } = result;
  return (
    <main className="space-y-6">
      {back}
      <h1 className="text-3xl font-bold tracking-tight">Payment details</h1>
      <PaymentSummary payment={payment} />
      {payment.status === "PENDING" && payment.paymentMethod === "STRIPE" && <PendingPaymentActions paymentId={payment.id} />}
      <Link href={`/recipient/requests/${payment.requestId}`} className={buttonVariants({ variant: "outline" })}>View request</Link>
    </main>
  );
}
