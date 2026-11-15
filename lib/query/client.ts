import {
  QueryClient,
  dehydrate,
  type DehydratedState,
} from "@tanstack/react-query";
import { shouldRetryRead } from "@/lib/api/errors";
import { identityKey, type QueryIdentity } from "./keys";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryRead,
        retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 2000),
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { retry: false },
    },
  });
}

export async function clearSessionCache(client: QueryClient) {
  // Cancel synchronously, then remove both queries and mutations immediately.
  const cancelled = client.cancelQueries();
  client.clear();
  await cancelled;
}

export type ScopedHydration = { identity: string; state: DehydratedState };
export function dehydrateForIdentity(
  client: QueryClient,
  identity: QueryIdentity,
): ScopedHydration {
  return {
    identity: identityKey(identity),
    state: dehydrate(client, {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: (query) => {
        const [scope, userId, role] = query.queryKey;
        return (
          query.state.status === "success" &&
          (scope === "public" ||
            (scope === "private" &&
              identity !== null &&
              userId === identity.id &&
              role === identity.role))
        );
      },
    }),
  };
}
