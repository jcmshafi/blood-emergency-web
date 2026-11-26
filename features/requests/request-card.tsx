import type { RequestContext } from "./context";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { bloodGroupLabels, type PublicRequest } from "./contracts";

const statuses = {
  OPEN: { label: "Open", tone: "info" },
  MATCHED: { label: "Matched", tone: "warning" },
  FULFILLED: { label: "Fulfilled", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
} as const;

export function RequestCard({ request, owned = false, context }: { request: PublicRequest; owned?: boolean; context?: RequestContext }) {
  const manage = owned || Boolean(context);
  const status = statuses[request.status];
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          aria-label={`Blood group ${bloodGroupLabels[request.bloodGroup]}`}
          className="flex size-16 items-center justify-center rounded-2xl bg-accent text-2xl font-bold text-accent-foreground"
        >
          {bloodGroupLabels[request.bloodGroup]}
        </span>
        <StatusBadge label={status.label} tone={status.tone} />
      </div>
      <h2 className="mt-5 break-words text-xl font-semibold">
        {request.patientName}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {request.unitsNeeded} {request.unitsNeeded === 1 ? "unit" : "units"}{" "}
        requested
      </p>
      <div className="mt-4">
        <StatusBadge
          label={
            request.urgency === "NORMAL"
              ? "Normal priority"
              : request.urgency === "URGENT"
                ? "Urgent"
                : "Critical"
          }
          tone={request.urgency === "NORMAL" ? "neutral" : "danger"}
        />
      </div>
      <div className="mt-5 flex items-start gap-2 border-t pt-4">
        <MapPin
          aria-hidden="true"
          className="mt-1 size-4 shrink-0 text-primary"
        />
        <div className="min-w-0 break-words text-sm">
          <p className="font-medium">{request.hospitalName}</p>
          <p className="mt-1 leading-6 text-muted-foreground">
            {request.hospitalAddress}
          </p>
        </div>
      </div>
      <p className="my-5 text-xs text-muted-foreground">
        Posted{" "}
        <time dateTime={request.createdAt}>
          {new Intl.DateTimeFormat("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Dhaka",
          }).format(new Date(request.createdAt))}
        </time>
      </p>
      <Link
        href={context ? `${context.base}/${request.id}` : owned ? `/recipient/requests/${request.id}` : `/requests/${request.id}`}
        className={buttonVariants({ variant: "outline", className: "mb-3" })}
      >
        {context && !context.owner ? "Manage request" : owned ? "View my request" : "View request details"}
      </Link>
      {manage ? null : request.status === "OPEN" ? (
        <Link
          href="/login?returnTo=%2Fdonor"
          className={buttonVariants({
            variant: "outline",
            className: "mt-auto",
          })}
        >
          Sign in as a donor <ArrowRight aria-hidden="true" />
        </Link>
      ) : (
        <p className="mt-auto rounded-md bg-muted px-3 py-3 text-sm text-muted-foreground">
          {request.status === "MATCHED"
            ? "Donor coordination is in progress."
            : "This request is closed."}
        </p>
      )}
    </article>
  );
}
