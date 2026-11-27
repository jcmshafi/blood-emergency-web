import Link from "next/link";
import type { ReactNode } from "react";
import type { OwnedRequest } from "./owned-contracts";
import { bloodGroupLabels } from "./contracts";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { RequestActions } from "./request-actions";
import { AssignmentActions } from "./assignment-actions";
import { recipientContext, type RequestContext } from "./context";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
function Detail({ name, children }: { name: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-sm text-muted-foreground">{name}</dt><dd className="mt-2 break-words whitespace-pre-wrap font-medium">{children}</dd></div>;
}
function DateValue({ value }: { value: string }) {
  return <time dateTime={value}>{date.format(new Date(value))}</time>;
}

export function OwnedRequestDetail({ request, matching, context = recipientContext }: { request: OwnedRequest; matching?: ReactNode; context?: RequestContext }) {
  return <main className="space-y-7">
    <Link href={context.base} className="text-sm font-semibold text-primary underline underline-offset-4">Back to {context.listLabel}</Link>
    <header>
      <p className="text-sm font-semibold text-primary">{context.owner ? "Your blood request" : "Blood request"}</p>
      <h1 className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-4xl">{request.patientName}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusBadge label={label(request.status)} tone={request.status === "FULFILLED" ? "success" : request.status === "OPEN" ? "info" : "neutral"} />
        <StatusBadge label={`${label(request.urgency)} priority`} tone={request.urgency === "NORMAL" ? "neutral" : "danger"} />
      </div>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">Contact information, coordinates, notes and donor assignments are visible only in authorised workspaces.</p>
      <Link href={`${context.base}/${request.id}/edit`} className={buttonVariants({ variant: "outline", className: "mt-4" })}>Edit request</Link>
      {request.status !== "CANCELLED" && <Link href={`${context.base}/${request.id}/contribute`} className={buttonVariants({ variant: "outline", className: "mt-4 ml-3" })}>Contribute to transport</Link>}
    </header>
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <section aria-labelledby="request-information" className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7">
        <h2 id="request-information" className="text-xl font-semibold">Request information</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <Detail name="Blood group">{bloodGroupLabels[request.bloodGroup]}</Detail>
          <Detail name="Units requested">{request.unitsNeeded}</Detail>
          <Detail name="Capacity filled">{request.unitsFulfilled} of {request.unitsNeeded} units</Detail>
          <Detail name="Completed donations">{request.assignments.filter(assignment => assignment.status === "COMPLETED").length}</Detail>
          <Detail name="Posted"><DateValue value={request.createdAt} /></Detail>
          <Detail name="Last updated"><DateValue value={request.updatedAt} /></Detail>
        </dl>
        <p className="mt-6 border-t pt-4 text-sm leading-6 text-muted-foreground">Capacity is filled when donors accept. A fulfilled request does not by itself mean the donations are completed.</p>
        <Link href={`/requests/${request.id}`} className={buttonVariants({ variant: "outline", className: "mt-5" })}>View public details</Link>
      </section>
      <section aria-labelledby="hospital-contact" className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7">
        <h2 id="hospital-contact" className="text-xl font-semibold">Hospital and contact</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <Detail name="Hospital">{request.hospitalName}</Detail>
          <Detail name="Address">{request.hospitalAddress}</Detail>
          <Detail name="Latitude">{request.latitude}</Detail>
          <Detail name="Longitude">{request.longitude}</Detail>
          <Detail name="Request contact">{request.contactNumber}</Detail>
          <Detail name="Request notes">{request.notes || "No notes provided."}</Detail>
        </dl>
      </section>
    </div>
    <section aria-labelledby="donor-assignments">
      <div className="mb-5"><h2 id="donor-assignments" className="text-2xl font-semibold">Donor assignments</h2>
        <p className="mt-2 text-sm text-muted-foreground">Follow each donor&apos;s confirmed assignment status.</p></div>
      {request.assignments.length ? <ul className="grid gap-5 lg:grid-cols-2">{request.assignments.map(assignment => <li key={assignment.id} className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="min-w-0 break-words text-lg font-semibold">{assignment.donor.name}</h3>
          <StatusBadge label={label(assignment.status)} tone={assignment.status === "COMPLETED" ? "success" : assignment.status === "ASSIGNED" ? "info" : "neutral"} /></div>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <Detail name="Donor blood group">{assignment.donor.donorProfile ? bloodGroupLabels[assignment.donor.donorProfile.bloodGroup] : "Not provided"}</Detail>
          <Detail name="Donor contact">{assignment.donor.donorProfile?.phone || assignment.donor.phone || "Not provided"}</Detail>
          <Detail name="Assigned"><DateValue value={assignment.createdAt} /></Detail>
          <Detail name="Completed">{assignment.completedAt ? <DateValue value={assignment.completedAt} /> : "Not completed"}</Detail>
          <Detail name="Assignment notes">{assignment.notes || "No notes provided."}</Detail>
        </dl>
        {context.owner && assignment.status === "ASSIGNED" && <AssignmentActions requestId={request.id} assignmentId={assignment.id} />}
      </li>)}</ul> : <EmptyState title="No donor assignments yet" description="Donors who accept the request will appear here with their assignment status." />}
    </section>
    {matching}
    <RequestActions id={request.id} cancelled={request.status === "CANCELLED"} context={context} />
  </main>;
}
