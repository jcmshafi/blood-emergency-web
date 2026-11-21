import { Suspense } from "react";
import { RequestFiltersForm } from "@/features/requests/request-filters";
import {
  parseRequestFilters,
  requestFilterParams,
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
  title: "Blood requests | Blood Emergency",
  description:
    "Browse recent blood requests, hospital information, blood groups and request status from the Blood Emergency community.",
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const filters = parseRequestFilters(await searchParams);
  const filtered = Object.values(filters).some(Boolean);
  const query = requestFilterParams(filters);
  query.set("page", "1");
  query.set("limit", "10");
  query.set("sortBy", "createdAt");
  query.set("sortOrder", "desc");
  const { data } = await serverApi(
    `/blood-requests?${query}`,
    publicRequestListSchema,
  );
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
            Showing {data.result.length} of {data.meta.total} requests, newest
            first.
          </p>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.result.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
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
