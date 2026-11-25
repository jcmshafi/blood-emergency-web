import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { historyHref, type HistoryControls } from "./contracts";

export function HistoryPagination({
  controls,
  page,
  totalPages,
}: {
  controls: HistoryControls;
  page: number;
  totalPages: number;
}) {
  if (totalPages < 2) return null;
  const style = buttonVariants({ variant: "outline", size: "sm" });
  const disabled = `${style} opacity-50`;
  return (
    <nav
      aria-label="Donation history pagination"
      className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t pt-6"
    >
      {page > 1 ? (
        <Link prefetch={false} href={historyHref(controls, page - 1)} className={style}>
          Previous
        </Link>
      ) : (
        <span aria-disabled="true" className={disabled}>
          Previous
        </span>
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link prefetch={false} href={historyHref(controls, page + 1)} className={style}>
          Next
        </Link>
      ) : (
        <span aria-disabled="true" className={disabled}>
          Next
        </span>
      )}
    </nav>
  );
}
