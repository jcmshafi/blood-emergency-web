import { redirect } from "next/navigation";
import { RequestPagination } from "@/features/requests/request-pagination";
import { Suspense } from "react";
import { RequestFiltersForm } from "@/features/requests/request-filters";
import {
  parseRequestFilters,
  parseRequestControls,
  parseRequestPage,
  requestListParams,
  requestListHref,
  type RequestSearchParams,
} from "@/features/requests/filters";
import type { Metadata } from "next";
import Link from "next/link";
import { serverApi } from "@/lib/api/api.server";
import { publicRequestListSchema } from "@/features/requests/contracts";
import { RequestCard } from "@/features/requests/request-card";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  title: "Blood requests",
  description:
    "Browse recent blood requests, hospital information, blood groups and request status from the Blood Emergency community.",
  alternates: { canonical: "/requests" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Blood Emergency",
    title: "Blood requests | Blood Emergency",
    description:
      "Browse recent blood requests, hospital information, blood groups and request status from the Blood Emergency community.",
    url: "/requests",
  },
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const params = await searchParams;
  const filters = parseRequestFilters(params);
  const controls = parseRequestControls(params);
  const page = parseRequestPage(params);
  const filtered = Object.values(filters).some(Boolean);
  const query = requestListParams(controls, page);
  query.set("page", String(page));
  query.set("limit", controls.limit);
  query.set("sortBy", controls.sortBy);
  query.set("sortOrder", controls.sortOrder);
  const { data } = await serverApi(
    `/blood-requests?${query}`,
    publicRequestListSchema,
  );
  const totalPages = Math.max(
    1,
    Math.ceil(data.meta.total / Number(controls.limit)),
  );
  if (page > totalPages) redirect(requestListHref(controls, totalPages));
  const first = (page - 1) * Number(controls.limit) + 1;
  return (
    <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col items-start justify-between gap-6 border-b pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            From the community
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            Blood requests
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            Explore recent requests and the hospital details behind each need.
            Check the status to see which requests are still open.
          </p>
        </div>
        <Link
          href="/register"
          className={buttonVariants({
            variant: "outline",
            className: "shrink-0",
          })}
        >
          Join the community
        </Link>
      </div>
      <Suspense fallback={<p className="mt-7">Loading filters...</p>}>
        <RequestFiltersForm />
      </Suspense>
      {data.result.length ? (
        <>
          <p className="my-6 text-sm text-muted-foreground">
            Showing {first} to {first + data.result.length - 1} of{" "}
            {data.meta.total} requests.
          </p>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.result.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
          <RequestPagination
            controls={controls}
            page={page}
            totalPages={totalPages}
          />
        </>
      ) : (
        <div className="mt-8">
          <EmptyState
            title={filtered ? "No matching requests" : "No requests yet"}
            description={
              filtered
                ? "Try a different search or clear your filters to see more requests."
                : "Requests will appear here when the community shares them. Create an account to get involved."
            }
            action={
              <Link
                href={filtered ? "/requests" : "/register"}
                className={buttonVariants()}
              >
                {filtered ? "View all requests" : "Create an account"}
              </Link>
            }
          />
        </div>
      )}
    </main>
  );
}
