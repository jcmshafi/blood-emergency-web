"use client";

import { useState } from "react";
import { ArrowRight, ShieldCheck, HeartHandshake, Droplet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currentUserSchema, type CurrentUser } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { browserApi } from "@/lib/api/browser";
import type { WorkspaceRole } from "@/lib/navigation";

const roles: { role: WorkspaceRole; label: string; Icon: typeof ShieldCheck }[] = [
  { role: "ADMIN", label: "Admin", Icon: ShieldCheck },
  { role: "DONOR", label: "Donor", Icon: Droplet },
  { role: "RECIPIENT", label: "Recipient", Icon: HeartHandshake },
];

export function DemoLoginButtons() {
  const [pendingRole, setPendingRole] = useState<WorkspaceRole>();
  const [error, setError] = useState<string>();

  async function login(role: WorkspaceRole) {
    if (pendingRole) return;
    setError(undefined);
    setPendingRole(role);
    try {
      const result = await browserApi("/auth/demo", currentUserSchema, {
        method: "POST",
        body: { role },
      });
      const user: CurrentUser = result.data;
      if (user.role !== role) throw new Error("Verified account role did not match.");
      window.location.assign(`/${role.toLowerCase()}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Demo login failed. Please try again.");
      setPendingRole(undefined);
    }
  }

  return (
    <section aria-labelledby="demo-login-heading" className="mt-8 border-t pt-6">
      <h2 id="demo-login-heading" className="text-base font-semibold">Try a demo workspace</h2>
      <p className="mt-1 text-sm text-muted-foreground">Choose a role to sign in with its configured demo account.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {roles.map(({ role, label, Icon }) => (
          <Button
            key={role}
            type="button"
            variant="outline"
            disabled={Boolean(pendingRole)}
            aria-busy={pendingRole === role}
            onClick={() => void login(role)}
            className="w-full justify-between"
          >
            <span className="inline-flex items-center gap-2"><Icon aria-hidden="true" />{pendingRole === role ? `Signing in as ${label}…` : `${label} demo login`}</span>
            <ArrowRight aria-hidden="true" />
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <p className="mt-3 text-xs text-muted-foreground">Demo credentials are read by the server and never sent to the browser.</p>
    </section>
  );
}
