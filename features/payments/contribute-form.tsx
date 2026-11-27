"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { checkoutResultSchema, contributeFormSchema, type ContributeFormValues } from "./contract";

const subscribe = () => () => {};
const newKey = () => crypto.randomUUID();

/**
 * Sends the contribution to the same-origin handler and follows the returned Stripe Checkout address.
 * One attempt key is kept for retries of the same amount, so a repeated click or a retry after
 * an unconfirmed response cannot create a second payment; it is replaced when the amount changes
 * or after the backend reports a failed attempt.
 */
export function ContributeForm({ requestId, api }: { requestId: string; api: string }) {
  "use no memo";
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  const attempt = useRef<{ key: string; amount: string } | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [message, setMessage] = useState("");
  const form = useForm<ContributeFormValues>({ resolver: zodResolver(contributeFormSchema), defaultValues: { amount: "" } });

  async function submit({ amount }: ContributeFormValues) {
    if (lock.current) return;
    lock.current = true;
    setMessage("");
    if (attempt.current?.amount !== amount) attempt.current = { key: newKey(), amount };
    try {
      const result = await browserApi(`${api}/${requestId}/contribute`, checkoutResultSchema, {
        method: "POST",
        body: { amount, idempotencyKey: attempt.current.key },
      });
      if (result.data.checkoutUrl) {
        setRedirecting(true);
        window.location.assign(result.data.checkoutUrl);
        return;
      }
      if (result.data.status === "PENDING") {
        setMessage("Your payment is still being prepared. Wait a moment and try again; the same attempt will be reused.");
      } else {
        attempt.current = null;
        setMessage(result.data.status === "COMPLETED"
          ? "That payment is already completed. Submit again only if you want to make another contribution."
          : "That payment attempt did not start. Please try again.");
      }
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        // A rejected amount or reused key is final for that attempt.
        if (error.status === 400 || error.status === 422) attempt.current = null;
        const mapped = normalizeFieldErrors(error, ["amount"]);
        if (mapped.fieldErrors.amount) form.setError("amount", { message: mapped.fieldErrors.amount }, { shouldFocus: true });
        setMessage(mapped.formErrors[0] ?? error.message);
      } else if (error instanceof ApiError && error.status === 502) {
        attempt.current = null; // the backend records a failed start as final; a retry needs a new attempt
        setMessage("The payment gateway could not start checkout. Nothing was charged. Please try again.");
      } else if (error instanceof ApiError && error.status === 503) {
        setMessage("Payments are temporarily unavailable. Nothing was charged. Please try again later.");
      } else {
        setMessage("We could not confirm whether checkout started. Nothing is charged until you pay on Stripe; trying again reuses the same attempt.");
      }
    }
    lock.current = false;
  }

  const pending = form.formState.isSubmitting || redirecting;
  return (
    <form noValidate aria-label="Contribute with Stripe" onSubmit={(event) => { void form.handleSubmit(submit)(event); }} className="space-y-5">
      <fieldset disabled={!hydrated || pending} className="space-y-5">
        <FormField id="contribute-amount" label="Amount (BDT)" required
          hint="Between 10.00 and 500,000.00, with up to two decimals. You enter payment details on Stripe’s secure page (test mode, no real money)."
          error={form.formState.errors.amount?.message}>
          {(attrs) => <input {...attrs} {...form.register("amount")} inputMode="decimal" autoComplete="off" placeholder="150.50"
            className="h-11 w-full rounded-md border bg-card px-3" />}
        </FormField>
      </fieldset>
      {message && <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">{message}</p>}
      {redirecting && <p role="status" className="text-sm text-muted-foreground">Redirecting to Stripe…</p>}
      <Button type="submit" disabled={!hydrated || pending}>{pending ? "Starting checkout..." : "Continue to Stripe"}</Button>
    </form>
  );
}
