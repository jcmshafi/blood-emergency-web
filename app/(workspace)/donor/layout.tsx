import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/shared/workspace-shell";
export const dynamic = "force-dynamic";
export default function DonorLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell role="DONOR">{children}</WorkspaceShell>;
}
