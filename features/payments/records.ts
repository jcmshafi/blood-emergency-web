import { z } from "zod";
import { listMetaSchema } from "@/lib/api/contracts";
import { bloodGroupLabels } from "@/features/requests/contracts";

export const paymentStatusSchema = z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
// BKASH rows are history from before the move to Stripe and must stay readable.
const paymentMethodSchema = z.enum(["STRIPE", "BKASH"]);
const bloodGroupSchema = z.enum(Object.keys(bloodGroupLabels) as [keyof typeof bloodGroupLabels, ...(keyof typeof bloodGroupLabels)[]]);

const base = {
  id: z.string().min(1),
  requestId: z.string().min(1),
  status: paymentStatusSchema,
  paymentMethod: paymentMethodSchema,
  currency: z.string().min(1),
  transactionId: z.string().nullish(),
  failureReason: z.string().nullish(),
  createdAt: z.string().datetime(),
};
const requestSummarySchema = z.object({ id: z.string().min(1), bloodGroup: bloodGroupSchema, hospitalName: z.string() });

export const paymentListItemSchema = z.object({ ...base, amount: z.string(), request: requestSummarySchema });
export type PaymentListItem = z.infer<typeof paymentListItemSchema>;
export const paymentListSchema = z.object({ meta: listMetaSchema, result: z.array(paymentListItemSchema) });

/** Detail projection: payer identity and gateway identifiers are deliberately not read. */
export const paymentDetailSchema = z.object({
  ...base,
  amountMinor: z.number().int().nonnegative(),
  request: requestSummarySchema.extend({ patientName: z.string() }),
});
export type PaymentDetail = z.infer<typeof paymentDetailSchema>;

/** The only data the browser receives when it re-checks or cancels a payment. */
export const paymentStateSchema = z.object({ status: paymentStatusSchema });

export const statusLabels: Record<PaymentStatus, string> = {
  PENDING: "Pending", COMPLETED: "Completed", FAILED: "Failed", CANCELLED: "Cancelled",
};
export const statusTones = {
  PENDING: "warning", COMPLETED: "success", FAILED: "danger", CANCELLED: "neutral",
} as const satisfies Record<PaymentStatus, string>;
export const methodLabels = { STRIPE: "Stripe (test mode)", BKASH: "bKash (earlier record)" } as const;

export const formatAmount = (currency: string, amount: string) => `${currency} ${amount}`;
export const formatPaymentDate = (value: string) =>
  `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(value))} (Dhaka)`;

// ---- URL state (shared by the server page and the client filter form) ----
export const paymentControlsSchema = z.object({
  status: paymentStatusSchema.or(z.literal("")),
  sortBy: z.enum(["createdAt", "amountMinor", "status"]),
  sortOrder: z.enum(["asc", "desc"]),
  limit: z.enum(["5", "10", "20", "50"]),
});
export type PaymentControls = z.infer<typeof paymentControlsSchema>;
export type PaymentSearchParams = Record<string, string | string[] | undefined>;

// Each field normalizes independently so one bad parameter keeps the others.
export function parsePaymentControls(params: PaymentSearchParams): PaymentControls {
  const s = paymentControlsSchema.shape;
  return {
    status: s.status.catch("").parse(params.status ?? ""),
    sortBy: s.sortBy.catch("createdAt").parse(params.sortBy),
    sortOrder: s.sortOrder.catch("desc").parse(params.sortOrder),
    limit: s.limit.catch("10").parse(params.limit),
  };
}
export function parsePaymentPage(params: PaymentSearchParams) {
  return z.string().regex(/^[1-9]\d*$/).transform(Number)
    .pipe(z.number().int().min(1).max(1000000)).catch(1).parse(params.page);
}
export const paymentsBasePath = "/recipient/payments";
// Only non-default values appear in the URL.
export function paymentsHref(controls: PaymentControls, page = 1) {
  const params = new URLSearchParams();
  if (controls.status) params.set("status", controls.status);
  if (controls.sortBy !== "createdAt") params.set("sortBy", controls.sortBy);
  if (controls.sortOrder !== "desc") params.set("sortOrder", controls.sortOrder);
  if (controls.limit !== "10") params.set("limit", controls.limit);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${paymentsBasePath}?${query}` : paymentsBasePath;
}
// Full explicit query for the API. The payer is never a parameter.
export function paymentsApiQuery(controls: PaymentControls, page: number) {
  const q = new URLSearchParams({ page: String(page), limit: controls.limit, sortBy: controls.sortBy, sortOrder: controls.sortOrder });
  if (controls.status) q.set("status", controls.status);
  return q;
}
