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
import { bloodGroupLabels } from "@/features/requests/contracts";
import { adminContext, recipientContext } from "@/features/requests/context";
import { buttonVariants } from "@/components/ui/button";
import { ContributeForm } from "./contribute-form";

/** Shared server page for the recipient and admin contribution routes. */
export async function ContributePage({ scope, params }: { scope: "recipient" | "admin"; params: Promise<{ id: string }> }) {
  const context = scope === "admin" ? adminContext : recipientContext;
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const returnTo = `${context.base}/${id.data}/contribute`;
  const access = await getWorkspaceAccess(scope === "admin" ? "ADMIN" : "RECIPIENT");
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
  const cancelled = request.status === "CANCELLED";
  return <main className="space-y-6">
    <Link href={`${context.base}/${request.id}`} className="text-sm font-semibold text-primary underline underline-offset-4">Back to request</Link>
    <header>
      <h1 className="text-3xl font-bold">Contribute to transport support</h1>
      <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
        Optional help with emergency transport costs for this request, paid in BDT through Stripe Checkout. It never affects the request or any donor&rsquo;s ability to accept it.
      </p>
    </header>
    <section aria-labelledby="contribute-summary" className="rounded-2xl border bg-card p-5 sm:p-7">
      <h2 id="contribute-summary" className="text-xl font-semibold">Request</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div><dt className="text-sm text-muted-foreground">Patient</dt><dd className="mt-1 break-words font-medium">{request.patientName}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Blood group</dt><dd className="mt-1 font-medium">{bloodGroupLabels[request.bloodGroup]}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Hospital</dt><dd className="mt-1 break-words font-medium">{request.hospitalName}</dd></div>
      </dl>
    </section>
    <section aria-labelledby="contribute-form" className="max-w-xl rounded-2xl border bg-card p-5 sm:p-7">
      <h2 id="contribute-form" className="text-xl font-semibold">Your contribution</h2>
      {cancelled
        ? <p role="status" className="mt-4 text-sm leading-6">This request is cancelled, so it cannot receive contributions.</p>
        : <div className="mt-4"><ContributeForm requestId={request.id} api={context.api} /></div>}
    </section>
  </main>;
}

function Unavailable() {
  return <main className="space-y-4"><h1 className="text-3xl font-bold">Account access unavailable</h1>
    <p>Your access has changed. Return to login to continue.</p>
    <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
  </main>;
}
