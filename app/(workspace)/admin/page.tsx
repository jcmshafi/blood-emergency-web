import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceOverview } from "@/components/shared/workspace-overview";
import { StatCard } from "@/components/shared/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { getWorkspaceAccess } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { readDashboardStats } from "@/features/admin/stats-data.server";
import { bloodGroupRows, urgencyRows } from "@/features/admin/stats-contract";
import { DistributionSection } from "@/features/admin/distribution-section";

export const metadata: Metadata = {
  title: "Admin overview",
  description: "Platform totals and blood request distributions.",
  robots: { index: false, follow: false },
};

const number = (value: number) => value.toLocaleString("en-GB");

export default async function AdminOverviewPage() {
  const access = await getWorkspaceAccess("ADMIN");
  // Non-ready states (redirect, recovery, blocked) are handled by the shared overview.
  if (access.state !== "ready") return <WorkspaceOverview role="ADMIN" />;
  const result = await readDashboardStats();
  if (result.state === "refresh") return <SessionRecovery returnTo="/admin" />;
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
  const stats = result.data;
  return (
    <main className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary">Admin workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Welcome, {access.user.name}</h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          Platform overview: current totals reported by the service. Figures can be up to 30 seconds old and no historical trends are
          available.
        </p>
      </header>
      <section aria-labelledby="people-heading">
        <h2 id="people-heading" className="text-xl font-semibold">People</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label="Total users" value={number(stats.totalUsers)} description="Excludes deleted accounts" />
          <StatCard label="Donors" value={number(stats.totalDonors)} description="Accounts with the donor role" />
          <StatCard label="Available donors" value={number(stats.availableDonors)} description="Marked available to donate" />
        </div>
      </section>
      <section aria-labelledby="requests-heading">
        <h2 id="requests-heading" className="text-xl font-semibold">Requests and donations</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Blood requests" value={number(stats.totalBloodRequests)} description="All non-deleted requests" />
          <StatCard label="Active emergencies" value={number(stats.activeEmergencies)} description="Open or matched" />
          <StatCard label="Fulfilled requests" value={number(stats.fulfilledRequests)} description="All units assigned" />
          <StatCard label="Completed donations" value={number(stats.totalDonationsCompleted)} description="Confirmed donations" />
        </div>
      </section>
      <section aria-labelledby="payments-heading">
        <h2 id="payments-heading" className="text-xl font-semibold">Payments</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <StatCard
            label="Completed payment volume"
            value={number(stats.totalPaymentsVolume)}
            description="Sum of completed payments, in the currency recorded by the service"
          />
          <StatCard label="Completed payments" value={number(stats.totalSuccessfulPayments)} />
        </div>
      </section>
      <div className="grid gap-6 xl:grid-cols-2">
        <DistributionSection
          id="blood-group"
          title="Requests by blood group"
          caption="Requests by blood group"
          firstHeader="Blood group"
          rows={bloodGroupRows(stats.requestsByBloodGroup)}
        />
        <DistributionSection
          id="urgency"
          title="Requests by urgency"
          caption="Requests by urgency"
          firstHeader="Urgency"
          rows={urgencyRows(stats.requestsByUrgency)}
        />
      </div>
      <section className="rounded-xl border p-5" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-semibold">Verified account</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{access.user.email}</p>
      </section>
    </main>
  );
}
