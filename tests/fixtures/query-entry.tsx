import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  QueryProvider,
  ScopedHydrationBoundary,
  useClearSessionCache,
} from "../../components/providers/query-provider";
import {
  createQueryClient,
  dehydrateForIdentity,
} from "../../lib/query/client";
import { queryKeys, type QueryIdentity } from "../../lib/query/keys";

const identities = [
  { id: "demo-donor", role: "DONOR" },
  { id: "demo-admin", role: "ADMIN" },
  { id: "demo-recipient", role: "RECIPIENT" },
] as const;
const serverClient = createQueryClient();
serverClient.setQueryData(
  queryKeys.private(identities[0], "profile"),
  "DONOR private data",
);
const donorSnapshot = dehydrateForIdentity(serverClient, identities[0]);
serverClient.clear();

function PrivateContent({
  identity,
  logout,
}: {
  identity: QueryIdentity;
  logout: () => void;
}) {
  const client = useQueryClient();
  const clear = useClearSessionCache();
  const query = useQuery({
    queryKey: identity ? queryKeys.private(identity, "profile") : ["anonymous"],
    enabled: identity !== null,
    queryFn: async ({ signal }) => {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 100);
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(signal.reason);
          },
          { once: true },
        );
      });
      return `${identity?.role} private data`;
    },
  });
  return (
    <>
      <p role="status">{identity ? (query.data ?? "Loading") : "Signed out"}</p>
      <button
        onClick={async () => {
          await clear();
          logout();
        }}
      >
        Logout
      </button>
      <button
        onClick={() => {
          document.getElementById("cache")!.textContent = String(
            client
              .getQueryCache()
              .getAll()
              .filter((q) => q.queryKey[0] === "private").length,
          );
        }}
      >
        Inspect cache
      </button>
      <output id="cache" />
    </>
  );
}
function App() {
  const [identity, setIdentity] = useState<QueryIdentity>(identities[0]);
  return (
    <>
      {identities.map((user) => (
        <button key={user.id} onClick={() => setIdentity(user)}>
          {user.role}
        </button>
      ))}
      <QueryProvider identity={identity}>
        <ScopedHydrationBoundary identity={identity} snapshot={donorSnapshot}>
          <PrivateContent
            identity={identity}
            logout={() => setIdentity(null)}
          />
        </ScopedHydrationBoundary>
      </QueryProvider>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
