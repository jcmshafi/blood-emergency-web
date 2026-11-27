import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { PaymentAccessChanged } from "@/features/payments/payment-access";
import { PaymentFilters } from "@/features/payments/payment-filters";
import {
  formatAmount, formatPaymentDate, methodLabels, parsePaymentControls, parsePaymentPage,
  paymentListSchema, paymentsApiQuery, paymentsBasePath, paymentsHref, statusLabels, statusTones,
  type PaymentSearchParams,
} from "@/features/payments/records";
import { bloodGroupLabels } from "@/features/requests/contracts";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Payments",
  description: "Your transport contribution payments.",
  robots: { index: false, follow: false },
};

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<PaymentSearchParams> }) {
  const params = await searchParams;
  const controls = parsePaymentControls(params);
  const page = parsePaymentPage(params);
  const returnTo = paymentsHref(controls, page);
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <PaymentAccessChanged />;

  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  let data;
  try {
    data = (await serverApi(`/payments/mine?${paymentsApiQuery(controls, page)}`, paymentListSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && error.status === 403) return <PaymentAccessChanged />;
    throw error;
  }
  const limit = Number(controls.limit);
  const totalPages = Math.max(1, Math.ceil(data.meta.total / limit));
  if (page > totalPages) redirect(paymentsHref(controls, totalPages));
  const filtered = Boolean(controls.status);
  const first = (page - 1) * limit + 1;
  const pageStyle = buttonVariants({ variant: "outline", size: "sm" });

  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-primary">Recipient workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Payments</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Your transport contributions and their verified status.</p>
      </header>
      <Suspense fallback={<p role="status">Loading filters...</p>}>
        <PaymentFilters />
      </Suspense>
      {data.result.length ? (
        <>
          <p className="text-sm text-muted-foreground">
            Showing {first} to {first + data.result.length - 1} of {data.meta.total} {filtered ? "matching " : ""}payments.
          </p>
          <ul className="grid gap-4 lg:grid-cols-2">
            {data.result.map((payment) => (
              <li key={payment.id} className="min-w-0">
                <article className="h-full rounded-2xl border bg-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">{formatAmount(payment.currency, payment.amount)}</h2>
                    <StatusBadge label={statusLabels[payment.status]} tone={statusTones[payment.status]} />
                  </div>
                  <p className="mt-3 break-words font-medium">{payment.request.hospitalName} · {bloodGroupLabels[payment.request.bloodGroup]}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{methodLabels[payment.paymentMethod]} · {formatPaymentDate(payment.createdAt)}</p>
                  <Link prefetch={false} href={`${paymentsBasePath}/${payment.id}`} className={buttonVariants({ variant: "outline", className: "mt-4" })}>View payment</Link>
                </article>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <nav aria-label="Payment pagination" className="flex flex-wrap items-center justify-center gap-3 border-t pt-6">
              {page > 1 ? <Link prefetch={false} href={paymentsHref(controls, page - 1)} className={pageStyle}>Previous</Link> : <span aria-disabled="true" className={`${pageStyle} opacity-50`}>Previous</span>}
              <p aria-current="page" className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              {page < totalPages ? <Link prefetch={false} href={paymentsHref(controls, page + 1)} className={pageStyle}>Next</Link> : <span aria-disabled="true" className={`${pageStyle} opacity-50`}>Next</span>}
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          title={filtered ? "No matching payments" : "No payments yet"}
          description={filtered ? "Try a different status or view all payments." : "Transport contributions you start from a request appear here."}
          action={<Link href={filtered ? paymentsBasePath : "/recipient/requests"} className={buttonVariants({ variant: "outline" })}>{filtered ? "View all payments" : "View my requests"}</Link>}
        />
      )}
    </main>
  );
}
