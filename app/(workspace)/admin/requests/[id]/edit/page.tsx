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
import { EditRequestForm } from "@/features/requests/edit-request-form";
import { createRequestSchema } from "@/features/requests/create-contract";

export const metadata: Metadata = {
  title: "Edit request",
  description: "Update a blood request.",
  robots: { index: false, follow: false },
};

export default async function AdminEditRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const returnTo = `/admin/requests/${id.data}/edit`;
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
  const initialValues = createRequestSchema.parse(
    Object.fromEntries(
      Object.keys(createRequestSchema.shape).map((key) => [
        key,
        key === "notes" ? (request.notes ?? "") : request[key as keyof typeof request],
      ]),
    ),
  );
  return (
    <main className="space-y-6">
      <Link href={`/admin/requests/${id.data}`} className="text-sm font-semibold text-primary underline underline-offset-4">
        Back to request
      </Link>
      <header>
        <h1 className="text-3xl font-bold">Edit request</h1>
        <p className="mt-3 text-muted-foreground">Review your changes before saving. Only changed fields will be updated.</p>
      </header>
      <EditRequestForm id={request.id} initialValues={initialValues} context={adminContext} />
    </main>
  );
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
