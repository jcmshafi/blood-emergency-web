import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { AvailabilityToggle } from "@/features/donations/availability-toggle";
import { DonorProfileForm } from "@/features/donations/donor-profile-form";
import { donorAccountSchema, toDonorFormValues } from "@/features/donations/profile-contract";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Donor profile",
  description: "Manage your donor details, location and availability.",
  robots: { index: false, follow: false },
};
const returnTo = "/donor/profile";

export default async function DonorProfilePage() {
  const access = await getWorkspaceAccess("DONOR");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <Unavailable />;
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  let account;
  try {
    account = (await serverApi("/users/me", donorAccountSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && error.status === 403) return <Unavailable />;
    throw error;
  }
  // A donor without a sub-profile yet is available by default (backend default).
  const donorProfile = account.donorProfile ?? { isAvailable: true };
  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-primary">Donor workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile &amp; availability</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Keep your blood group and location current so requests can be matched to you. Only changed fields are saved.
        </p>
      </header>
      <section aria-labelledby="account-heading" className="rounded-xl border p-5">
        <h2 id="account-heading" className="font-semibold">Account</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{account.email}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Email, role and account status are managed by administrators. Your last donation date is recorded when an
          assignment is completed and cannot be edited here.
        </p>
      </section>
      <AvailabilityToggle identity={{ id: account.id, role: account.role }} initial={donorProfile} />
      <DonorProfileForm initialValues={toDonorFormValues(account.donorProfile)} />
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
