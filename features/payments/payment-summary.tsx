import { StatusBadge } from "@/components/shared/status-badge";
import { bloodGroupLabels } from "@/features/requests/contracts";
import { formatAmount, formatPaymentDate, methodLabels, statusLabels, statusTones, type PaymentDetail } from "./records";

export function PaymentSummary({ payment }: { payment: PaymentDetail }) {
  const rows = [
    ["Amount", formatAmount(payment.currency, (payment.amountMinor / 100).toFixed(2))],
    ["Method", methodLabels[payment.paymentMethod]],
    ["Started", formatPaymentDate(payment.createdAt)],
    ["Patient", payment.request.patientName],
    ["Blood group", bloodGroupLabels[payment.request.bloodGroup]],
    ["Hospital", payment.request.hospitalName],
    ...(payment.status === "COMPLETED" && payment.transactionId ? [["Transaction reference", payment.transactionId]] : []),
    ...(payment.status === "FAILED" && payment.failureReason ? [["Reason", payment.failureReason]] : []),
  ];
  return (
    <section aria-labelledby="payment-summary" className="rounded-2xl border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="payment-summary" className="text-xl font-semibold">Payment details</h2>
        <StatusBadge label={statusLabels[payment.status]} tone={statusTones[payment.status]} />
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
