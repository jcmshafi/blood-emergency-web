import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { roleLabels, type WorkspaceRole } from "@/lib/navigation";
import {
  getWorkspaceAccess,
  redirectToLogin,
} from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";

const descriptions: Record<WorkspaceRole, string> = {
  ADMIN:
    "Your verified administrator workspace. Management tools will appear here as those features ship.",
  DONOR:
    "Your verified donor workspace. Donation activity and availability tools will appear here as those features ship.",
  RECIPIENT:
    "Your verified recipient workspace. Blood request and payment tools will appear here as those features ship.",
};

export async function WorkspaceOverview({ role }: { role: WorkspaceRole }) {
  const access = await getWorkspaceAccess(role);
  if (access.state !== "ready") {
    if (access.state === "refresh")
      return <SessionRecovery returnTo={`/${role.toLowerCase()}`} />;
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
            Contact an administrator if you believe this is an error, or return
            to login.
          </p>
          <Link
            className={`${buttonVariants({ variant: "outline" })} mt-6`}
            href="/login?reason=blocked"
          >
            Return to login <ArrowRight aria-hidden="true" />
          </Link>
        </main>
      );
    redirectToLogin(`/${role.toLowerCase()}`);
  }
  return (
    <main className="mx-auto max-w-3xl space-y-7">
      <div>
        <p className="text-sm font-semibold text-primary">
          {roleLabels[role]} workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome, {access.user.name}
        </h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          {descriptions[role]}
        </p>
      </div>
      <section
        aria-labelledby="account-heading"
        className="rounded-xl border bg-card p-5 sm:p-6"
      >
        <div className="flex items-start gap-4">
          <ShieldCheck
            aria-hidden="true"
            className="mt-1 size-6 shrink-0 text-primary"
          />
          <div className="min-w-0 flex-1">
            <h2 id="account-heading" className="text-lg font-semibold">
              Verified account
            </h2>
            <p className="mt-1 break-all text-sm text-muted-foreground">
              {access.user.email}
            </p>
            <p className="mt-3 text-sm">
              Role:{" "}
              <span className="font-medium">
                {roleLabels[access.user.role]}
              </span>{" "}
              · Status:{" "}
              <span className="font-medium">{access.user.status}</span>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
