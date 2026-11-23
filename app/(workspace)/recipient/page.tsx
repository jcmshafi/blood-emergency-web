import { WorkspaceOverview } from "@/components/shared/workspace-overview";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getWorkspaceAccess } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { ownedRequestListSchema } from "@/features/requests/owned-contracts";
import { bloodGroupLabels } from "@/features/requests/contracts";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Recipient overview",
  description: "Your blood request activity and current request status.",
  robots: { index: false, follow: false },
};

export default async function RecipientOverviewPage() {
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state !== "ready") return <WorkspaceOverview role="RECIPIENT" />;
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  let data;
  try {
    data = (await serverApi(
      "/blood-requests/mine?limit=3&page=1&sortBy=createdAt&sortOrder=desc",
      ownedRequestListSchema,
      { accessToken },
    )).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo="/recipient" />;
    if (error instanceof ApiError && error.status === 403) return (
      <main className="space-y-4">
        <h1 className="text-3xl font-bold">Your account cannot open this workspace</h1>
        <p>Account access has changed. Please return to login.</p>
        <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
      </main>
    );
    throw error;
  }
  const summary = data.summary;
  return (
    <main className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary">Recipient workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Welcome, {access.user.name}</h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">Follow your blood requests and see where coordination stands.</p>
      </header>
      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="text-xl font-semibold">Your request summary</h2>
        <p className="mt-2 text-sm text-muted-foreground">All your non-deleted requests, beyond the recent preview below.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label="Total requests" value={summary.total} description="All request statuses" />
          <StatCard label="Open" value={summary.open} description="Seeking donor support" />
          <StatCard label="Matched" value={summary.matched} description="Donor coordination underway" />
          <StatCard label="Fulfilled" value={summary.fulfilled} description="Request capacity filled; donation completion is tracked separately" />
          <StatCard label="Cancelled" value={summary.cancelled} description="No longer seeking support" />
        </div>
      </section>
      <section aria-labelledby="recent-heading">
        <h2 id="recent-heading" className="text-xl font-semibold">Recent requests</h2>
        <Link href="/recipient/requests" className="mt-3 inline-block font-semibold text-primary underline underline-offset-4">View all my requests</Link>
        <p className="mt-2 text-sm text-muted-foreground">Your latest {data.result.length} of {summary.total} requests.</p>
        {data.result.length ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {data.result.map(request => (
              <article key={request.id} className="min-w-0 rounded-2xl border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-2xl font-bold text-primary">{bloodGroupLabels[request.bloodGroup]}</span>
                  <StatusBadge label={request.status.charAt(0) + request.status.slice(1).toLowerCase()} tone="neutral" />
                </div>
                <h3 className="mt-4 break-words text-lg font-semibold">{request.patientName}</h3>
                <p className="mt-2 break-words text-sm text-muted-foreground">{request.hospitalName}</p>
                <p className="mt-2 text-sm">{request.unitsNeeded} {request.unitsNeeded === 1 ? "unit" : "units"} requested</p>
                <Link className={buttonVariants({ variant: "outline", className: "mt-5" })} href={`/recipient/requests/${request.id}`}>View my request</Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-5"><EmptyState title="No requests yet" description="You have no blood requests on this account. Explore current community requests while preparing your own details." action={<Link href="/requests" className={buttonVariants({ variant: "outline" })}>Browse community requests</Link>} /></div>
        )}
      </section>
      <section className="rounded-xl border p-5" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-semibold">Verified account</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{access.user.email}</p>
      </section>
    </main>
  );
}
