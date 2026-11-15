import { createRoot } from "react-dom/client";
import { browserApi } from "../../lib/api/browser";
import { currentUserSchema } from "../../lib/api/contracts";
import { QueryProvider } from "../../components/providers/query-provider";
import { SessionRecovery } from "../../features/auth/session-recovery";
import { logoutSession } from "../../lib/auth/session-client";

const recovery = new URLSearchParams(location.search).has("recovery");
function App() {
  return (
    <QueryProvider identity={{ id: "donor", role: "DONOR" }}>
      {recovery ? (
        <SessionRecovery returnTo="/donor" />
      ) : (
        <>
          <p>Private donor content</p>
          <button
            onClick={() => {
              void Promise.all(
                [1, 2, 3].map(() => browserApi("/users/me", currentUserSchema)),
              )
                .then(() => {
                  document.getElementById("result")!.textContent = "Recovered";
                })
                .catch(() => undefined);
            }}
          >
            Load profile
          </button>
          <button
            onClick={() => {
              void logoutSession();
            }}
          >
            Logout
          </button>
          <output id="result" />
        </>
      )}
    </QueryProvider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
