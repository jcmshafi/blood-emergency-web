import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { profileSchema, toFormValues } from "@/features/profile/contracts";
import { ProfileForm } from "@/features/profile/profile-form";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Recipient profile", description: "Manage your contact details.",
  robots: { index: false, follow: false },
};
const returnTo = "/recipient/profile";

export default async function RecipientProfilePage() {
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <Unavailable />;
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  let profile;
  try {
    profile = (await serverApi("/users/me", profileSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && error.status === 403) return <Unavailable />;
    throw error;
  }
  return <main className="space-y-6">
    <header>
      <p className="text-sm font-semibold text-primary">Recipient workspace</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Keep your contact details current. Only changed fields are saved.</p>
    </header>
    <section aria-labelledby="account-heading" className="rounded-xl border p-5">
      <h2 id="account-heading" className="font-semibold">Account</h2>
      <p className="mt-2 break-words text-sm text-muted-foreground">{profile.email}</p>
      <p className="mt-1 text-sm text-muted-foreground">Email, role and account status are managed by administrators and cannot be changed here.</p>
    </section>
    <ProfileForm initialValues={toFormValues(profile)} />
  </main>;
}

function Unavailable() {
  return <main className="space-y-4"><h1 className="text-3xl font-bold">Account access unavailable</h1>
    <p>Your access has changed. Return to login to continue.</p>
    <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>Return to login</Link>
  </main>;
}
