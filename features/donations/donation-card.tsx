import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { bloodGroupLabels } from "@/features/requests/contracts";
import { donationStatusLabels, type DonationAssignment, type DonationStatus } from "./contracts";

const tones: Record<DonationStatus, "info" | "success" | "neutral"> = {
  ASSIGNED: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};
const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

export function DonationCard({ donation }: { donation: DonationAssignment }) {
  const { request } = donation;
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
      </dl>
      {donation.notes && <p className="mt-3 break-words text-sm text-muted-foreground">Note: {donation.notes}</p>}
      <Link className={buttonVariants({ variant: "outline", className: "mt-5" })} href={`/requests/${request.id}`}>
        View request details
      </Link>
    </article>
  );
}
