import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { ownedRequestListSchema } from "@/features/requests/owned-contracts";
import { parseRequestControls, parseRequestFilters, parseRequestPage, requestListHref, requestListParams, type RequestSearchParams } from "@/features/requests/filters";
import { RequestFiltersForm } from "@/features/requests/request-filters";
import { RequestPagination } from "@/features/requests/request-pagination";
import { RequestCard } from "@/features/requests/request-card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "My requests", description: "Search and follow your own blood requests.",
  robots: { index: false, follow: false },
};
const basePath = "/recipient/requests";

export default async function RecipientRequestsPage({ searchParams }: { searchParams: Promise<RequestSearchParams> }) {
  const params = await searchParams;
  const controls = parseRequestControls(params);
  const page = parseRequestPage(params);
  const returnTo = requestListHref(controls, page, basePath);
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <main><h1 className="text-3xl font-bold">Account access unavailable</h1></main>;
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  const query = requestListParams(controls, page);
  query.set("limit", controls.limit);
  query.set("page", String(page));
  query.set("sortBy", controls.sortBy);
  query.set("sortOrder", controls.sortOrder);
  let data;
  try {
    data = (await serverApi(`/blood-requests/mine?${query}`, ownedRequestListSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && error.status === 403) return <main className="space-y-4">
      <h1 className="text-3xl font-bold">Account access unavailable</h1>
      <p>Your access has changed. Return to login to continue.</p>
      <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
    </main>;
    throw error;
  }
  const totalPages = Math.max(1, Math.ceil(data.meta.total / Number(controls.limit)));
  if (page > totalPages) redirect(requestListHref(controls, totalPages, basePath));
  const filtered = Object.values(parseRequestFilters(params)).some(Boolean);
  const first = (page - 1) * Number(controls.limit) + 1;
  return <main>
    <header className="mb-7">
      <p className="text-sm font-semibold text-primary">Recipient workspace</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">My requests</h1>
      <Link href="/recipient/requests/new" className={buttonVariants({ className: "mt-4" })}>Create blood request</Link>
      <p className="mt-3 text-muted-foreground">Search and follow the requests you have shared.</p>
    </header>
    <section aria-label="All your requests" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard label="Total requests" value={data.summary.total} description="All your non-deleted requests, regardless of filters" />
      <StatCard label="Open" value={data.summary.open} />
      <StatCard label="Matched" value={data.summary.matched} />
      <StatCard label="Fulfilled" value={data.summary.fulfilled} description="Capacity filled; donation completion is tracked separately" />
      <StatCard label="Cancelled" value={data.summary.cancelled} />
    </section>
    <Suspense fallback={<p role="status">Loading filters...</p>}><RequestFiltersForm basePath={basePath} /></Suspense>
    {data.result.length ? <>
      <p className="my-6 text-sm text-muted-foreground">Showing {first} to {first + data.result.length - 1} of {data.meta.total} matching requests.</p>
      <div className="grid gap-5 lg:grid-cols-2">{data.result.map(request => <RequestCard key={request.id} request={request} owned />)}</div>
      <RequestPagination controls={controls} page={page} totalPages={totalPages} basePath={basePath} />
    </> : <div className="mt-7"><EmptyState title={filtered ? "No matching requests" : "No requests yet"}
      description={filtered ? "Try different filters or view all your requests." : "You have no blood requests on this account."}
      action={<Link href={filtered ? basePath : "/recipient"} className={buttonVariants({ variant: "outline" })}>{filtered ? "View all my requests" : "Back to overview"}</Link>} /></div>}
  </main>;
}
