import { createRoot } from "react-dom/client";
import { ErrorBoundaryHandler } from "next/dist/client/components/error-boundary";
import ErrorPage from "../../app/error";
import GlobalError from "../../app/global-error";

const global = new URLSearchParams(location.search).has("global");
let failing = true;
document.addEventListener("resolve-test-failure", () => {
  failing = false;
});
function FailingContent() {
  if (failing) throw new Error("PRIVATE_TEST_ERROR_DO_NOT_RENDER");
  const content = (
    <main>
      <h1>Recovered content</h1>
    </main>
  );
  return global ? (
    <html lang="en">
      <body>{content}</body>
    </html>
  ) : (
    content
  );
}
function Fallback({ error, reset }: { error: Error; reset?: () => void }) {
  if (!reset) throw new Error("Expected framework reset callback");
  return global ? (
    <GlobalError error={error} reset={reset} />
  ) : (
    <ErrorPage error={error} reset={reset} />
  );
}
createRoot(global ? document : document.getElementById("root")!).render(
  <ErrorBoundaryHandler pathname="/fixture" errorComponent={Fallback}>
    <FailingContent />
  </ErrorBoundaryHandler>,
);
