"use client";

import {
  roleLabels,
  roleNavigation,
  type WorkspaceRole,
} from "@/lib/navigation";
import { usePathname } from "next/navigation";
import { ResponsiveNavigation } from "./responsive-navigation";

/** Presentation only: the protected server layout must verify role and route access. */
export function WorkspaceNavigation({
  role,
  currentPath,
  enabledPaths,
}: {
  role: WorkspaceRole;
  currentPath?: string;
  enabledPaths: readonly string[];
}) {
  const pathname = usePathname();
  const items = roleNavigation[role].filter((item) =>
    enabledPaths.includes(item.href),
  );
  if (!items.length) return null;
  return (
    <ResponsiveNavigation
      key={role}
      label={`${roleLabels[role]} navigation`}
      items={items}
      currentPath={currentPath ?? pathname ?? `/${role.toLowerCase()}`}
      variant="sidebar"
    />
  );
}
