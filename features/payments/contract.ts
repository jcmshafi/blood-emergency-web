import { z } from "zod";

export const MIN_AMOUNT_BDT = 10;
export const MAX_AMOUNT_BDT = 500_000;

/** BDT text with at most two decimals, 10.00 to 500,000.00. Parsed as text so no float arithmetic is involved. */
export const amountSchema = z
  .string()
  .trim()
  .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter an amount in BDT with up to two decimals, for example 150.50")
  .refine((value) => Number(value) >= MIN_AMOUNT_BDT && Number(value) <= MAX_AMOUNT_BDT, {
    message: "Amount must be between 10.00 and 500,000.00 BDT",
  });

export const contributeFormSchema = z.object({ amount: amountSchema });
export type ContributeFormValues = z.infer<typeof contributeFormSchema>;

/** Same-origin body. Strict: no payer, status or provider field can be sent from the browser. */
export const contributeBodySchema = z
  .object({
    amount: amountSchema,
    idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/, "Invalid attempt key"),
  })
  .strict();

const paymentStatus = z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]);

/** Backend result of POST /payments/stripe/checkout, reduced to what the browser needs. */
export const backendCheckoutSchema = z.object({
  payment: z.object({ id: z.string().min(1), status: paymentStatus }),
  checkoutUrl: z.string().nullable(),
});

/** Same-origin handler result. `checkoutUrl` is null while the backend is still preparing the attempt, or when it failed. */
export const checkoutResultSchema = z.object({
  paymentId: z.string().min(1),
  status: paymentStatus,
  checkoutUrl: z.string().url().nullable(),
});
export type CheckoutResult = z.infer<typeof checkoutResultSchema>;
