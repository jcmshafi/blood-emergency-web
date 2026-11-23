import type { Metadata } from "next";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { CreateRequestWizard } from "@/features/requests/create-request-wizard";
export const metadata: Metadata = { title: "Create blood request", robots: { index: false, follow: false } };
export default async function NewRequestPage() {
  const access = await getWorkspaceAccess("RECIPIENT");
  if (access.state === "refresh") return <SessionRecovery returnTo="/recipient/requests/new" />;
  if (access.state === "expired") redirectToLogin("/recipient/requests/new");
  if (access.state === "blocked") return <main><h1>Account access unavailable</h1></main>;
  return <main className="space-y-7"><header><h1 className="text-3xl font-bold tracking-tight">Create blood request</h1><p className="mt-3 text-muted-foreground">Share the details, then review your request before publishing.</p></header><CreateRequestWizard /></main>;
}
