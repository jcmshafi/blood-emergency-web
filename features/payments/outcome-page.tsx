import Link from "next/link";
import { redirectToLogin } from "@/lib/auth/workspace.server";
import { getServerSession } from "@/lib/auth/session.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { adminContext, recipientContext } from "@/features/requests/context";
import { buttonVariants } from "@/components/ui/button";
import { PaymentAccessChanged } from "./payment-access";
import { PendingPaymentActions } from "./payment-actions";
import { PaymentSummary } from "./payment-summary";
import { readPayment } from "./payment-read.server";
import { paymentsBasePath, type PaymentSearchParams, type PaymentStatus } from "./records";

export type OutcomeRoute = "success" | "cancel" | "failure";

const copy: Record<PaymentStatus, { title: string; text: string }> = {
  COMPLETED: { title: "Payment completed", text: "Stripe confirmed your transport contribution. Thank you." },
  PENDING: { title: "Payment not confirmed yet", text: "We have not received confirmation for this payment. If you paid, confirmation can take a moment. If a card was declined or you left checkout, you can cancel this payment and try again." },
  FAILED: { title: "Payment failed", text: "This payment did not complete. You can start a new contribution from the request." },
  CANCELLED: { title: "Payment cancelled", text: "This checkout was cancelled. You can start a new contribution from the request." },
};

/**
 * Shared by /payment/success, /cancel and /failure. The route Stripe (or a link) used is only
 * context: what is shown always comes from the authorized backend record, never from the URL.
 */
export async function OutcomePage({ route, searchParams }: { route: OutcomeRoute; searchParams: Promise<PaymentSearchParams> }) {
  const value = (await searchParams).payment;
  const reference = typeof value === "string" ? value : "";
  const returnTo = reference ? `/payment/${route}?payment=${encodeURIComponent(reference)}` : `/payment/${route}`;
  const session = await getServerSession();
  if (session.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (session.state === "expired") redirectToLogin(returnTo);
  if (session.state === "blocked") return <Shell><PaymentAccessChanged /></Shell>;
  const { role } = session.user;

  const result = role === "DONOR" ? { state: "unavailable" as const } : await readPayment(reference);
  if (result.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (result.state === "unavailable") {
    return (
      <Shell>
        <main className="space-y-4">
          <h1 className="text-3xl font-bold">Payment unavailable</h1>
          <p className="text-muted-foreground">We could not show a payment for this link with your account.</p>
          <Link href={role === "RECIPIENT" ? paymentsBasePath : role === "ADMIN" ? adminContext.base : "/"} className={buttonVariants({ variant: "outline" })}>
            {role === "RECIPIENT" ? "View my payments" : role === "ADMIN" ? "View blood requests" : "Return home"}
          </Link>
        </main>
      </Shell>
    );
  }

  const { payment } = result;
  const base = role === "ADMIN" ? adminContext.base : recipientContext.base;
  const retry = payment.status === "FAILED" || payment.status === "CANCELLED";
  return (
    <Shell>
      <main className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">{copy[payment.status].title}</h1>
          <p className="mt-3 leading-7 text-muted-foreground">{copy[payment.status].text}</p>
        </header>
        <PaymentSummary payment={payment} />
        {payment.status === "PENDING" && <PendingPaymentActions paymentId={payment.id} />}
        <nav aria-label="Payment next steps" className="flex flex-wrap gap-3">
          {retry && <Link href={`${base}/${payment.requestId}/contribute`} className={buttonVariants()}>Try again</Link>}
          <Link href={`${base}/${payment.requestId}`} className={buttonVariants({ variant: "outline" })}>Back to request</Link>
          {role === "RECIPIENT" && <Link href={`${paymentsBasePath}/${payment.id}`} className={buttonVariants({ variant: "outline" })}>View payment record</Link>}
        </nav>
      </main>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">{children}</div>;
}
