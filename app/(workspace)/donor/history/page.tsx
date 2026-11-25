import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import {
  historyApiQuery,
  historyBasePath,
  historyHref,
  parseHistoryControls,
  parseHistoryPage,
  type HistorySearchParams,
} from "@/features/donations/contracts";
import { readDonorHistory } from "@/features/donations/history-data.server";
import { HistoryFilters } from "@/features/donations/history-filters";
import { HistoryPagination } from "@/features/donations/history-pagination";
import { DonationCard } from "@/features/donations/donation-card";
import { EligibilityCard } from "@/features/donations/eligibility-card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Donation history",
  description: "Your accepted, completed and cancelled donation assignments.",
  robots: { index: false, follow: false },
};

function AccessChanged() {
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-bold">Account access unavailable</h1>
      <p>Your access has changed. Return to login to continue.</p>
      <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>
        Return to login
      </Link>
    </main>
  );
}

export default async function DonorHistoryPage({
  searchParams,
}: {
  searchParams: Promise<HistorySearchParams>;
}) {
  const params = await searchParams;
  const controls = parseHistoryControls(params);
  const page = parseHistoryPage(params);
  const returnTo = historyHref(controls, page);
  const access = await getWorkspaceAccess("DONOR");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <AccessChanged />;

  const result = await readDonorHistory(historyApiQuery(controls, page));
  if (result.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (result.state === "forbidden") return <AccessChanged />;
  const { data } = result;

  const limit = Number(controls.limit);
  const totalPages = Math.max(1, Math.ceil(data.meta.total / limit));
  if (page > totalPages) redirect(historyHref(controls, totalPages));
  const { summary } = data;
  const filtered = Boolean(controls.status);
  const first = (page - 1) * limit + 1;

  return (
    <main className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary">Donor workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Donation history</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Every request you have accepted, with its current assignment status.
        </p>
      </header>
      <section aria-label="All your donation activity" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Accepted" value={summary.totalAssigned} description="All assignments, regardless of filters" />
        <StatCard label="Active" value={summary.totalActive} description="Assigned and awaiting completion" />
        <StatCard label="Completed" value={summary.totalCompleted} />
        <StatCard label="Cancelled" value={summary.totalCancelled} />
      </section>
      <EligibilityCard summary={summary} />
      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-xl font-semibold">Assignments</h2>
        <Suspense fallback={<p role="status">Loading filters...</p>}>
          <HistoryFilters />
        </Suspense>
        {data.donations.length ? (
          <>
            <p className="my-6 text-sm text-muted-foreground">
              Showing {first} to {first + data.donations.length - 1} of {data.meta.total}{" "}
              {filtered ? "matching " : ""}assignments.
            </p>
            <div className="grid gap-5 lg:grid-cols-2">
              {data.donations.map((donation) => (
                <DonationCard
                  key={donation.id}
                  donation={donation}
                  identity={{ id: access.user.id, role: access.user.role }}
                />
              ))}
            </div>
            <HistoryPagination controls={controls} page={page} totalPages={totalPages} />
          </>
        ) : (
          <div className="mt-7">
            <EmptyState
              title={filtered ? "No matching assignments" : "No donations yet"}
              description={
                filtered
                  ? "Try a different status or view all of your history."
                  : "You have not accepted any blood requests yet. Browse current requests to help."
              }
              action={
                <Link
                  href={filtered ? historyBasePath : "/requests"}
                  className={buttonVariants({ variant: "outline" })}
                >
                  {filtered ? "View all history" : "Browse blood requests"}
                </Link>
              }
            />
          </div>
        )}
      </section>
    </main>
  );
}
