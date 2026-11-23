import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { requestListHref, type RequestControls } from "./filters";

export function RequestPagination({
  controls,
  page,
  totalPages,
  basePath = "/requests",
}: {
  controls: RequestControls;
  page: number;
  totalPages: number;
  basePath?: "/requests" | "/recipient/requests";
}) {
  if (totalPages < 2) return null;
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => start + i,
  );
  const style = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <nav
      aria-label="Request pagination"
      className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t pt-6"
    >
      {page > 1 ? (
        <Link
          prefetch={false}
          href={requestListHref(controls, page - 1, basePath)}
          className={style}
        >
          Previous
        </Link>
      ) : (
        <span aria-disabled="true" className={`${style} opacity-50`}>
          Previous
        </span>
      )}
      {start > 1 && (
        <>
          <Link
            prefetch={false}
            href={requestListHref(controls, 1, basePath)}
            aria-label="Page 1"
            className={style}
          >
            1
          </Link>
          {start > 2 && <span aria-hidden="true">…</span>}
        </>
      )}
      {pages.map((number) =>
        number === page ? (
          <span
            key={number}
            aria-current="page"
            aria-label={`Page ${number}`}
            className={buttonVariants({ size: "sm" })}
          >
            {number}
          </span>
        ) : (
          <Link
            key={number}
            prefetch={false}
            href={requestListHref(controls, number, basePath)}
            aria-label={`Page ${number}`}
            className={style}
          >
            {number}
          </Link>
        ),
      )}
      {pages.at(-1)! < totalPages && (
        <>
          {pages.at(-1)! < totalPages - 1 && <span aria-hidden="true">…</span>}
          <Link
            prefetch={false}
            href={requestListHref(controls, totalPages, basePath)}
            aria-label={`Page ${totalPages}`}
            className={style}
          >
            {totalPages}
          </Link>
        </>
      )}
      {page < totalPages ? (
        <Link
          prefetch={false}
          href={requestListHref(controls, page + 1, basePath)}
          className={style}
        >
          Next
        </Link>
      ) : (
        <span aria-disabled="true" className={`${style} opacity-50`}>
          Next
        </span>
      )}
      <p className="w-full text-center text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
    </nav>
  );
}
