import type { ReactNode } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

const control = "h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base";

/** A native GET form: filters work without JavaScript, apply on submit and reset the page to 1. */
export function FilterForm({ label, clearHref, children }: { label: string; clearHref: string; children: ReactNode }) {
  return (
    <form method="get" action={clearHref} aria-label={label} className="mt-7 rounded-2xl border bg-card p-5">
      <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button type="submit">Apply filters</Button>
        <Link href={clearHref} className={buttonVariants({ variant: "outline" })}>
          Clear filters
        </Link>
      </div>
    </form>
  );
}

export function TextFilter({ id, name, label, value, hint }: { id: string; name: string; label: string; value: string; hint?: string }) {
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input id={id} name={name} defaultValue={value} maxLength={100} className={control} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectFilter({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className={control}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
