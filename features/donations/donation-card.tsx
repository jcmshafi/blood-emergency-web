import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { bloodGroupLabels } from "@/features/requests/contracts";
import type { QueryIdentity } from "@/lib/query/keys";
import { donationStatusLabels, type DonationAssignment, type DonationStatus } from "./contracts";
import { DonationActions } from "./donation-actions";

const tones: Record<DonationStatus, "info" | "success" | "neutral"> = {
  ASSIGNED: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};
const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

type Identity = NonNullable<QueryIdentity>;

export function DonationCard({ donation, identity }: { donation: DonationAssignment; identity?: Identity }) {
  const { request } = donation;
  const capacity = `${request.unitsFulfilled} of ${request.unitsNeeded}`;
  return (
    <article className="min-w-0 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-2xl font-bold text-primary">{bloodGroupLabels[request.bloodGroup]}</span>
        <StatusBadge label={donationStatusLabels[donation.status]} tone={tones[donation.status]} />
      </div>
      <h3 className="mt-4 break-words text-lg font-semibold">{request.patientName}</h3>
      <p className="mt-1 break-words text-sm text-muted-foreground">{request.hospitalName}</p>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Accepted</dt>
          <dd className="font-medium">{formatDate(donation.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Completed</dt>
          <dd className="font-medium">{donation.completedAt ? formatDate(donation.completedAt) : "Not completed"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">Request capacity</dt>
          <dd className="font-medium">{capacity} units assigned</dd>
          <dd className="text-xs text-muted-foreground">
            Assigned units include donors who have not donated yet. Only completed assignments count as donations.
          </dd>
        </div>
      </dl>
      {donation.notes && <p className="mt-3 break-words text-sm text-muted-foreground">Note: {donation.notes}</p>}
      {identity && donation.status === "ASSIGNED" && (
        <DonationActions assignmentId={donation.id} identity={identity} />
      )}
      <Link className={buttonVariants({ variant: "outline", className: "mt-5" })} href={`/requests/${request.id}`}>
        View request details
      </Link>
    </article>
  );
}
