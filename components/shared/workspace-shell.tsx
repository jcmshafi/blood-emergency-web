import type { ReactNode } from "react";
import { WorkspaceNavigation } from "@/components/shared/navigation/workspace-navigation";
import type { WorkspaceRole } from "@/lib/navigation";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { getWorkspaceAccess } from "@/lib/auth/workspace.server";
import { QueryProvider } from "@/components/providers/query-provider";
import { LogoutButton } from "@/features/auth/logout-button";

export async function WorkspaceShell({
  role,
  children,
}: {
  role: WorkspaceRole;
  children: ReactNode;
}) {
  const access = await getWorkspaceAccess(role);
  if (access.state === "refresh")
    return <SessionRecovery returnTo={`/${role.toLowerCase()}`} />;
  if (access.state === "expired")
    return <SessionRecovery returnTo={`/${role.toLowerCase()}`} expired />;
  if (access.state === "blocked")
    return (
      <main className="mx-auto max-w-2xl px-5 py-16">
        <p className="text-sm font-semibold text-destructive">
          Account access unavailable
        </p>
        <h1 className="mt-3 text-3xl font-bold">
          Your account cannot open this workspace
        </h1>
        <p className="mt-4 text-muted-foreground">
          Contact an administrator if you believe this is an error, or return to
          login.
        </p>
        <a
          href="/login?reason=blocked"
          className="mt-6 inline-flex min-h-11 items-center rounded-md border px-4 py-2 font-semibold"
        >
          Return to login
        </a>
      </main>
    );
  return (
    <QueryProvider identity={{ id: access.user.id, role: access.user.role }}>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row md:items-start md:py-10">
        <div className="flex items-center justify-between gap-3 md:w-60 md:shrink-0 md:flex-col md:items-stretch">
          <WorkspaceNavigation
            role={role}
            enabledPaths={role === "RECIPIENT" ? ["/recipient", "/recipient/requests", "/recipient/payments", "/recipient/profile"] : role === "DONOR" ? ["/donor", "/donor/history", "/donor/profile"] : ["/admin", "/admin/users", "/admin/requests", "/admin/audit-logs"]}
          />
          <LogoutButton />
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </QueryProvider>
  );
}
