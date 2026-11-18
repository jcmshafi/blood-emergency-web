import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { serverApi } from "@/lib/api/api.server";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { bloodGroupLabels, publicRequestListSchema } from "./contracts";

export async function HomeRequestPreview() {
  let result;
  try {
    result = await serverApi(
      "/blood-requests?status=OPEN&limit=3&page=1&sortBy=createdAt&sortOrder=desc",
      publicRequestListSchema,
    );
  } catch {
    // A document reload retries the streamed server fetch even when already on this URL.
    return (
      <EmptyState
        title="Requests are temporarily unavailable"
        description="We couldn't load the latest requests. Please try again shortly. You can still sign in to your workspace."
        action={
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/" className={buttonVariants({ variant: "outline" })}>
            Try again
          </a>
        }
      />
    );
  }
  if (!result.data.result.length) {
    return (
      <EmptyState
        title="No open requests right now"
        description="New requests will appear here when they are posted. Create an account to connect with the community."
        action={
          <Link
            href="/register"
            className={buttonVariants({ variant: "outline" })}
          >
            Join the community
          </Link>
        }
      />
    );
  }
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {result.data.result.map((request) => (
        <article
          key={request.id}
          className="flex min-w-0 flex-col rounded-2xl border bg-card p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="flex size-16 items-center justify-center rounded-2xl bg-accent text-2xl font-bold text-accent-foreground"
              aria-label={`Blood group ${bloodGroupLabels[request.bloodGroup]}`}
            >
              {bloodGroupLabels[request.bloodGroup]}
            </span>
            <StatusBadge
              label={
                request.urgency === "NORMAL"
                  ? "Normal priority"
                  : request.urgency === "URGENT"
                    ? "Urgent"
                    : "Critical"
              }
              tone={request.urgency === "NORMAL" ? "info" : "danger"}
            />
          </div>
          <h3 className="mt-5 break-words text-lg font-semibold">
            {request.patientName}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {request.unitsNeeded} {request.unitsNeeded === 1 ? "unit" : "units"}{" "}
            requested · Open request
          </p>
          <div className="mt-5 flex items-start gap-2 border-t pt-4 text-sm">
            <MapPin
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            <div className="min-w-0 break-words">
              <p className="font-medium">{request.hospitalName}</p>
              <p className="mt-1 text-muted-foreground">
                {request.hospitalAddress}
              </p>
            </div>
          </div>
          <p className="my-4 text-xs text-muted-foreground">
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
            href="/login?returnTo=%2Fdonor"
            className={buttonVariants({
              variant: "outline",
              className: "mt-auto",
            })}
          >
            Sign in as a donor <ArrowRight aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}
