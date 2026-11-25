"use client";
import { useMemo, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import {
  historyBasePath,
  historyHref,
  parseHistoryControls,
  type HistoryControls,
} from "./contracts";

const selectClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base";

/** Every change is written to the URL (page resets to 1) so back/forward and links work. */
export function HistoryFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const query = searchParams.toString();
  const controls = useMemo(() => {
    const q = new URLSearchParams(query);
    return parseHistoryControls(
      Object.fromEntries(
        Array.from(new Set(q.keys()), (k) => [
          k,
          q.getAll(k).length === 1 ? q.get(k)! : q.getAll(k),
        ]),
      ),
    );
  }, [query]);

  function update(patch: Partial<HistoryControls>) {
    startTransition(() =>
      router.push(historyHref({ ...controls, ...patch }), { scroll: false }),
    );
  }
  const field = <K extends keyof HistoryControls>(key: K) => ({
    value: controls[key],
    onChange: (event: { target: { value: string } }) =>
      update({ [key]: event.target.value } as Partial<HistoryControls>),
  });

  return (
    <form
      aria-label="Filter donation history"
      aria-busy={pending}
      onSubmit={(e) => e.preventDefault()}
      className="mt-7 rounded-2xl border bg-card p-5"
    >
      <fieldset
        disabled={pending}
        className="grid items-start gap-4 disabled:opacity-60 sm:grid-cols-2 xl:grid-cols-4"
      >
        <legend className="sr-only">Filter and sort donation history</legend>
        <FormField id="history-status" label="Status">
          {(a) => (
            <select {...a} {...field("status")} className={selectClass}>
              <option value="">All statuses</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          )}
        </FormField>
        <FormField id="history-sort" label="Sort by">
          {(a) => (
            <select {...a} {...field("sortBy")} className={selectClass}>
              <option value="createdAt">Date accepted</option>
              <option value="updatedAt">Last updated</option>
              <option value="completedAt">Date completed</option>
            </select>
          )}
        </FormField>
        <FormField id="history-order" label="Sort order">
          {(a) => (
            <select {...a} {...field("sortOrder")} className={selectClass}>
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          )}
        </FormField>
        <FormField id="history-limit" label="Entries per page">
          {(a) => (
            <select {...a} {...field("limit")} className={selectClass}>
              {[5, 10, 20, 50].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <div className="sm:col-span-2 xl:col-span-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(historyBasePath, { scroll: false })}
          >
            Clear filters
          </Button>
        </div>
      </fieldset>
      {pending && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Updating history...
        </p>
      )}
    </form>
  );
}
