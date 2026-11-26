import type { Metadata } from "next";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { CreateRequestWizard } from "@/features/requests/create-request-wizard";
import { adminContext } from "@/features/requests/context";

export const metadata: Metadata = { title: "Create blood request", robots: { index: false, follow: false } };
const path = "/admin/requests/new";

export default async function AdminNewRequestPage() {
  const access = await getWorkspaceAccess("ADMIN");
  if (access.state === "refresh") return <SessionRecovery returnTo={path} />;
  if (access.state === "expired") redirectToLogin(path);
  if (access.state === "blocked") return <main><h1 className="text-3xl font-bold">Account access unavailable</h1></main>;
  return (
    <main className="space-y-7">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Create blood request</h1>
        <p className="mt-3 text-muted-foreground">
          Enter the details, then review them before publishing. The request is owned by your administrator account.
        </p>
      </header>
      <CreateRequestWizard context={adminContext} />
    </main>
  );
}
