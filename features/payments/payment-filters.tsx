"use client";
import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { parsePaymentControls, paymentsBasePath, paymentsHref, type PaymentControls } from "./records";

const selectClass = "h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base";
const options = {
  status: [["", "All statuses"], ["PENDING", "Pending"], ["COMPLETED", "Completed"], ["FAILED", "Failed"], ["CANCELLED", "Cancelled"]],
  sortBy: [["createdAt", "Date started"], ["amountMinor", "Amount"], ["status", "Status"]],
  sortOrder: [["desc", "Descending"], ["asc", "Ascending"]],
  limit: [["5", "5"], ["10", "10"], ["20", "20"], ["50", "50"]],
} as const;
const labels = { status: "Status", sortBy: "Sort by", sortOrder: "Sort order", limit: "Entries per page" } as const;

/** Every change is written to the URL (page resets to 1) so back/forward and links work. */
export function PaymentFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const controls = parsePaymentControls(Object.fromEntries(searchParams.entries()));
  const update = (patch: Partial<PaymentControls>) =>
    startTransition(() => router.push(paymentsHref({ ...controls, ...patch }), { scroll: false }));

  return (
    <form aria-label="Filter payments" aria-busy={pending} onSubmit={(event) => event.preventDefault()} className="rounded-2xl border bg-card p-5">
      <fieldset disabled={pending} className="grid items-start gap-4 disabled:opacity-60 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="sr-only">Filter and sort payments</legend>
        {(Object.keys(options) as (keyof typeof options)[]).map((key) => (
          <FormField key={key} id={`payment-${key}`} label={labels[key]}>
            {(attrs) => (
              <select {...attrs} value={controls[key]} onChange={(event) => update({ [key]: event.target.value } as Partial<PaymentControls>)} className={selectClass}>
                {options[key].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            )}
          </FormField>
        ))}
        <div className="sm:col-span-2 xl:col-span-4">
          <Button type="button" variant="outline" onClick={() => router.push(paymentsBasePath, { scroll: false })}>Clear filters</Button>
        </div>
      </fieldset>
      {pending && <p role="status" className="mt-3 text-sm text-muted-foreground">Updating payments...</p>}
    </form>
  );
}
