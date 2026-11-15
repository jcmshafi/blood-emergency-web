import type { ReactNode } from "react";

// This structural layout is not an access guard. Phase 2C adds authorization.
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
