import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { getServerSession } from "@/lib/auth/session.server";
import {
  bloodGroupLabels,
  publicRequestSchema,
} from "@/features/requests/contracts";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { AcceptRequest } from "@/features/donations/accept-request";

export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const parsed = z.string().uuid().safeParse((await params).id);
  if (!parsed.success) notFound();
  const url = `/requests/${parsed.data}`;
  const description = "View public blood request information, hospital details and current status.";
  return {
    metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
    title: "Request details",
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "en_GB",
      siteName: "Blood Emergency",
      title: "Request details | Blood Emergency",
      description,
      url,
    },
  };
}

async function NextAction({ id, open, acceptable }: { id: string; open: boolean; acceptable: boolean }) {
  const returnTo = encodeURIComponent(`/requests/${id}`);
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <p className="text-sm text-muted-foreground">
        Account access is temporarily unavailable. You can still view this
        public request.
      </p>
    );
  }
  if (session.state === "blocked")
    return (
      <p role="status">
        Your account cannot access a workspace. Contact an administrator for
        help.
      </p>
    );
  if (session.state === "authenticated") {
    const role = session.user.role.toLowerCase();
    if (session.user.role === "DONOR" && acceptable) {
      return (
        <div className="space-y-5">
          <AcceptRequest requestId={id} />
          <Link href="/donor" className={buttonVariants({ variant: "outline" })}>
            Open donor workspace
          </Link>
        </div>
      );
    }
    return (
      <>
        <p className="mb-4 leading-7 text-muted-foreground">
          {session.user.role === "DONOR" && open
            ? "Continue to your donor workspace to coordinate your activity."
            : "Manage your activity from your own workspace."}
        </p>
        <Link
          href={`/${role}`}
          className={buttonVariants({ variant: "outline" })}
        >
          Open {role} workspace
        </Link>
      </>
    );
  }
  if (session.state === "refresh")
    return (
      <Link
        href={`/session/recovery?returnTo=${returnTo}`}
        className={buttonVariants({ variant: "outline" })}
      >
        Restore your session
      </Link>
    );
  return (
    <>
      <p className="mb-4 leading-7 text-muted-foreground">
        {open
          ? "Sign in to continue to your role's workspace. Viewing this request does not reserve or accept a donation."
          : "You can sign in to review your own activity or browse other requests."}
      </p>
      <Link href={`/login?returnTo=${returnTo}`} className={buttonVariants()}>
        Sign in to continue
      </Link>
    </>
  );
}

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const parsed = z
    .string()
    .uuid()
    .safeParse((await params).id);
  if (!parsed.success) notFound();
  let request;
  try {
    request = (
      await serverApi(`/blood-requests/${parsed.data}`, publicRequestSchema)
    ).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const open = request.status === "OPEN";
  // The backend decides eligibility; the form is offered only while capacity remains.
  const acceptable =
    (request.status === "OPEN" || request.status === "MATCHED") && request.unitsFulfilled < request.unitsNeeded;
  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "Asia/Dhaka",
  });
  return (
    <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <Link
        href="/requests"
        className="text-sm font-semibold text-primary underline underline-offset-4"
      >
        Back to blood requests
      </Link>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <article className="min-w-0 rounded-3xl border bg-card p-6 sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Blood request
          </p>
          <h1 className="mt-4 break-words text-3xl font-bold tracking-tight sm:text-4xl">
            {request.patientName}
          </h1>
          <div className="mt-5 flex flex-wrap gap-2">
            <StatusBadge
              label={
                request.status.charAt(0) + request.status.slice(1).toLowerCase()
              }
              tone={
                open
                  ? "info"
                  : request.status === "FULFILLED"
                    ? "success"
                    : "neutral"
              }
            />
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
          <dl className="mt-8 grid gap-6 border-t pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Blood group</dt>
              <dd className="mt-2 text-3xl font-bold text-primary">
                {bloodGroupLabels[request.bloodGroup]}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Units requested</dt>
              <dd className="mt-2 text-3xl font-bold">{request.unitsNeeded}</dd>
            </div>
            <div className="min-w-0 sm:col-span-2">
              <dt className="text-sm text-muted-foreground">Hospital</dt>
              <dd className="mt-2 break-words text-lg font-semibold">
                {request.hospitalName}
              </dd>
              <dd className="mt-1 break-words leading-7 text-muted-foreground">
                {request.hospitalAddress}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Posted</dt>
              <dd className="mt-2">
                <time dateTime={request.createdAt}>
                  {date.format(new Date(request.createdAt))}
                </time>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Last updated</dt>
              <dd className="mt-2">
                <time dateTime={request.updatedAt}>
                  {date.format(new Date(request.updatedAt))}
                </time>
              </dd>
            </div>
          </dl>
        </article>
        <aside
          aria-labelledby="next-step-heading"
          className="rounded-3xl border bg-muted/40 p-6 sm:p-8"
        >
          <h2 id="next-step-heading" className="text-xl font-semibold">
            {open
              ? "Your next step"
              : request.status === "MATCHED"
                ? "Coordination is in progress"
                : "This request is closed"}
          </h2>
          {!open && (
            <p className="mt-3 leading-7 text-muted-foreground">
              {request.status === "MATCHED"
                ? "This request already has donor coordination underway."
                : "This request is no longer open for new donor support."}
            </p>
          )}
          <div className="mt-5">
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">
                  Checking account access...
                </p>
              }
            >
              <NextAction id={request.id} open={open} acceptable={acceptable} />
            </Suspense>
          </div>
          <p className="mt-6 border-t pt-5 text-sm leading-6 text-muted-foreground">
            Contact information and donor assignments are kept in authorised
            workspaces.
          </p>
        </aside>
      </div>
    </main>
  );
}
