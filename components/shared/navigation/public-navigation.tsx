"use client";

import { usePathname } from "next/navigation";
import { publicNavigation } from "@/lib/navigation";
import { ResponsiveNavigation } from "./responsive-navigation";

export function PublicNavigation() {
  const pathname = usePathname();
  return (
    <ResponsiveNavigation
      label="Main navigation"
      items={publicNavigation}
      currentPath={pathname}
    />
  );
}
