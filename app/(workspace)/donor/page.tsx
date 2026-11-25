import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceOverview } from "@/components/shared/workspace-overview";
import { getWorkspaceAccess } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { historyApiQuery, parseHistoryControls } from "@/features/donations/contracts";
import { readDonorHistory } from "@/features/donations/history-data.server";
import { DonationCard } from "@/features/donations/donation-card";
import { EligibilityCard } from "@/features/donations/eligibility-card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Donor overview",
  description: "Your donation activity, eligibility and recent assignments.",
  robots: { index: false, follow: false },
};

export default async function DonorOverviewPage() {
  const access = await getWorkspaceAccess("DONOR");
  // Non-ready states (redirect, recovery, blocked) are handled by the shared overview.
  if (access.state !== "ready") return <WorkspaceOverview role="DONOR" />;

  const query = historyApiQuery(parseHistoryControls({ limit: "5" }), 1);
  const result = await readDonorHistory(query);
  if (result.state === "refresh") return <SessionRecovery returnTo="/donor" />;
  if (result.state === "forbidden")
    return (
      <main className="space-y-4">
        <h1 className="text-3xl font-bold">Your account cannot open this workspace</h1>
        <p>Account access has changed. Please return to login.</p>
        <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>
          Return to login
        </Link>
      </main>
    );
  const { summary, donations } = result.data;

  return (
    <main className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary">Donor workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Welcome, {access.user.name}</h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          Track your donations and see when you can help again.
        </p>
      </header>
      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="text-xl font-semibold">Your donation summary</h2>
        <p className="mt-2 text-sm text-muted-foreground">Totals cover all of your assignments, beyond the recent preview below.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Donations completed" value={summary.totalDonations} description="Lifetime completed donations" />
          <StatCard label="Active assignments" value={summary.totalActive} description="Awaiting completion" />
          <StatCard label="Accepted requests" value={summary.totalAssigned} description="All statuses" />
          <StatCard label="Cancelled" value={summary.totalCancelled} />
        </div>
      </section>
      <EligibilityCard summary={summary} />
      <section aria-labelledby="recent-heading">
        <h2 id="recent-heading" className="text-xl font-semibold">Recent assignments</h2>
        <Link href="/donor/history" className="mt-3 inline-block font-semibold text-primary underline underline-offset-4">
          View full donation history
        </Link>
        {donations.length ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              Your latest {donations.length} of {summary.totalAssigned} assignments.
            </p>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {donations.map((donation) => (
                <DonationCard key={donation.id} donation={donation} identity={{ id: access.user.id, role: access.user.role }} />
              ))}
            </div>
          </>
        ) : (
          <div className="mt-5">
            <EmptyState
              title="No donations yet"
              description="You have not accepted any blood requests yet. Browse current requests to help."
              action={
                <Link href="/requests" className={buttonVariants({ variant: "outline" })}>
                  Browse blood requests
                </Link>
              }
            />
          </div>
        )}
      </section>
      <section className="rounded-xl border p-5" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-semibold">Verified account</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{access.user.email}</p>
      </section>
    </main>
  );
}
