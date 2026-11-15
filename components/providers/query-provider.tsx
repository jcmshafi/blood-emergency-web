"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  HydrationBoundary,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import {
  clearSessionCache,
  createQueryClient,
  type ScopedHydration,
} from "@/lib/query/client";
import { identityKey, type QueryIdentity } from "@/lib/query/keys";
import { sessionEndedEvent } from "@/lib/auth/session-client";

function IdentityProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const end = () => {
      setEnded(true);
      void clearSessionCache(client);
    };
    window.addEventListener(sessionEndedEvent, end);
    return () => window.removeEventListener(sessionEndedEvent, end);
  }, [client]);
  useEffect(
    () => () => {
      void clearSessionCache(client);
    },
    [client],
  );
  return (
    <QueryClientProvider client={client}>
      {ended ? (
        <p role="status" className="p-6">
          Your session has ended. Returning to login…
        </p>
      ) : (
        children
      )}
    </QueryClientProvider>
  );
}

export function QueryProvider({
  identity,
  children,
}: {
  identity: QueryIdentity;
  children: ReactNode;
}) {
  // Keying creates a fresh tree/cache before the new identity can render.
  return (
    <IdentityProvider key={identityKey(identity)}>{children}</IdentityProvider>
  );
}

export function ScopedHydrationBoundary({
  identity,
  snapshot,
  children,
}: {
  identity: QueryIdentity;
  snapshot: ScopedHydration;
  children: ReactNode;
}) {
  return (
    <HydrationBoundary
      state={
        snapshot.identity === identityKey(identity) ? snapshot.state : undefined
      }
    >
      {children}
    </HydrationBoundary>
  );
}

export function useClearSessionCache() {
  const client = useQueryClient();
  return () => clearSessionCache(client);
}
