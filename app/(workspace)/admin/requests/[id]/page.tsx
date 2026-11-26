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
import { adminContext } from "@/features/requests/context";
import { buttonVariants } from "@/components/ui/button";
import { OwnedRequestDetail } from "@/features/requests/owned-request-detail";

export const metadata: Metadata = {
  title: "Request details",
  description: "Review, edit, cancel or delete a blood request.",
  robots: { index: false, follow: false },
};

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const returnTo = `/admin/requests/${id.data}`;
  const access = await getWorkspaceAccess("ADMIN");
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
  return <OwnedRequestDetail request={request} context={adminContext} />;
}

function Unavailable() {
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-bold">Account access unavailable</h1>
      <p>Your access has changed. Return to login to continue.</p>
      <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>
        Return to login
      </Link>
    </main>
  );
}
