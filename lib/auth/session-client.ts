import { currentUserSchema } from "@/lib/api/contracts";
import { requestApi } from "@/lib/api/transport";
import { z } from "zod";
import { loginUrl, safeReturnUrl } from "./return-url";

let pendingRefresh: Promise<void> | undefined;
let refreshVersion = 0;
let ending: Promise<void> | undefined;
export const sessionEndedEvent = "blood-emergency:session-ended";
export function currentRefreshVersion() {
  return refreshVersion;
}
export function isSessionEnding() {
  return ending !== undefined;
}
export function waitForRefresh() {
  return pendingRefresh?.catch(() => undefined);
}

export function refreshSession(recovery = false) {
  if (!pendingRefresh) {
    pendingRefresh = requestApi("/api/auth/refresh", currentUserSchema, {
      method: "POST",
      body: { recovery },
    }).then(() => {
      refreshVersion++;
      pendingRefresh = undefined;
    });
  }
  return pendingRefresh;
}

export function endSession(destination?: string) {
  if (!ending) {
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event(sessionEndedEvent));
    ending = (async () => {
      // Finish any cookie-issuing refresh before clearing cookies through logout.
      await waitForRefresh();
      try {
        await requestApi("/api/auth/logout", z.null(), { method: "POST" });
      } catch {
        /* UI still clears and navigates if the connection is unavailable. */
      }
      if (typeof window !== "undefined")
        window.location.replace(
          destination ??
            loginUrl(window.location.pathname + window.location.search),
        );
    })();
  }
  return ending;
}

export function logoutSession() {
  return endSession(loginUrl("/"));
}
export async function recoverServerSession(returnTo: string, expired = false) {
  if (expired) return endSession(loginUrl(returnTo));
  try {
    await refreshSession(true);
    if (!isSessionEnding()) window.location.replace(safeReturnUrl(returnTo));
  } catch {
    await endSession(loginUrl(returnTo));
  }
}
