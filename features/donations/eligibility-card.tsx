import { StatusBadge } from "@/components/shared/status-badge";
import type { DonationSummary } from "./contracts";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

/** Shows the platform's 90-day cooldown. This is platform scheduling, not medical clearance. */
export function EligibilityCard({ summary }: { summary: DonationSummary }) {
  return (
    <section aria-labelledby="eligibility-heading" className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="eligibility-heading" className="text-lg font-semibold">Donation eligibility</h2>
        <StatusBadge
          tone={summary.isEligibleNow ? "success" : "warning"}
          label={summary.isEligibleNow ? "Eligible now" : "In cooldown"}
        />
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted-foreground">Last completed donation</dt>
          <dd className="mt-1 font-medium">{summary.lastDonationDate ? formatDate(summary.lastDonationDate) : "None recorded"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Next eligible date</dt>
          <dd className="mt-1 font-medium">{summary.nextEligibleDate ? formatDate(summary.nextEligibleDate) : "Available once you are ready"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Days remaining</dt>
          <dd className="mt-1 font-medium tabular-nums">{summary.isEligibleNow ? "0" : summary.daysUntilEligible}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">
        The platform applies a 90-day gap between completed donations. This is scheduling guidance,
        not medical clearance; follow your donation centre&apos;s advice.
      </p>
      <p className="mt-2 text-sm">
        Availability: <span className="font-medium">{summary.isAvailable ? "Available to accept requests" : "Not currently available"}</span>
      </p>
    </section>
  );
}
