"use client";

import { useSyncExternalStore } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutSession } from "@/lib/auth/session-client";

const subscribe = () => () => {};

/**
 * Ends the session and opens the login page. Repeat clicks share one logout, and the
 * query provider hides the private workspace as soon as it starts.
 */
export function LogoutButton() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <Button variant="outline" disabled={!hydrated} onClick={() => void logoutSession()}>
      <LogOut aria-hidden="true" />
      Log out
    </Button>
  );
}
