import { createRoot } from "react-dom/client";
import { WorkspaceNavigation } from "../../components/shared/navigation/workspace-navigation";
import { roleNavigation, type WorkspaceRole } from "../../lib/navigation";

const params = new URLSearchParams(window.location.search);
const role = (params.get("role") || "DONOR") as WorkspaceRole;
const paths = roleNavigation[role].map((item) => item.href);
createRoot(document.getElementById("root")!).render(
  <div className="p-4">
    <WorkspaceNavigation
      role={role}
      currentPath={`${paths[1]}/example`}
      enabledPaths={paths}
    />
    <main className="mt-6">
      <h1>Navigation test fixture</h1>
      <button type="button">Outside action</button>
    </main>
  </div>,
);
// Prevent test destinations from leaving this isolated document; React still
// receives the click and exercises the component's close handler.
document.addEventListener(
  "click",
  (event) => {
    if (event.target instanceof Element && event.target.closest("a"))
      event.preventDefault();
  },
  true,
);
