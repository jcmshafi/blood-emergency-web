import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { ownedRequestSchema } from "@/features/requests/owned-contracts";
import { OwnedRequestDetail } from "@/features/requests/owned-request-detail";
import { buttonVariants } from "@/components/ui/button";
import { Suspense } from "react";
import { MatchingFilter } from "@/features/requests/matching-filter";
import { DonorMatches } from "@/features/requests/donor-matches";
import { distanceSchema } from "@/features/requests/matching-contract";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "My request details", description: "Review your blood request and donor assignments.",
  robots: { index: false, follow: false },
};

export default async function OwnerRequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ maxDistanceKm?: string | string[] }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const raw = (await searchParams).maxDistanceKm;
  const parsedDistance = distanceSchema.safeParse(raw ?? "");
  const distance = parsedDistance.success ? parsedDistance.data : "";
  const returnTo = `/recipient/requests/${id.data}${distance ? `?maxDistanceKm=${encodeURIComponent(distance)}` : ""}`;
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <Unavailable />;
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  let request;
  try {
    request = (await serverApi(`/blood-requests/${id.data}/workspace`, ownedRequestSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && error.status === 403) return <Unavailable />;
    throw error;
  }
  return <OwnedRequestDetail request={request} matching={<section aria-labelledby="matching-heading" className="space-y-5 rounded-2xl border p-5 sm:p-7">
    <div><h2 id="matching-heading" className="text-2xl font-semibold">Matching donors</h2>
      <p className="mt-2 text-sm text-muted-foreground">Available compatible donors, closest first. A match does not assign or reserve a donor. Eligibility is checked again on acceptance.</p>
      {request.status !== "OPEN" && <p className="mt-2 text-sm text-muted-foreground">This request is {request.status.toLowerCase()}. Matches are informational; request status still governs acceptance.</p>}
      <MatchingFilter key={String(raw ?? "")} id={id.data} value={typeof raw === "string" ? raw : ""} />
    </div>
    {!parsedDistance.success ? <p role="alert">Invalid distance filter. Enter a positive number or clear the distance to see donors.</p> : <Suspense key={distance} fallback={<div role="status"><span className="sr-only">Loading donor matches</span><Skeleton aria-hidden="true" className="h-40" /></div>}>
      <DonorMatches id={id.data} distance={distance} accessToken={accessToken} returnTo={returnTo} />
    </Suspense>}
  </section>} />;
}

function Unavailable() {
  return <main className="space-y-4"><h1 className="text-3xl font-bold">Account access unavailable</h1>
    <p>Your access has changed. Return to login to continue.</p>
    <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
  </main>;
}
