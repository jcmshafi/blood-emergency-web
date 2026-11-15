import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  description,
  icon,
  className,
}: {
  label: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "min-w-0 rounded-lg border bg-card p-5 text-card-foreground sm:p-6",
        className,
      )}
    >
      <dt className="flex items-center justify-between gap-3 text-sm font-medium text-muted-foreground">
        {label}
        <span aria-hidden="true" className="text-primary [&_svg]:size-5">
          {icon}
        </span>
      </dt>
      <dd className="mt-3 break-words text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
      {description && (
        <dd className="mt-2 text-sm text-muted-foreground">{description}</dd>
      )}
    </dl>
  );
}
