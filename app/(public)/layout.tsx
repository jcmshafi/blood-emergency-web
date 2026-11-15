import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shared/navigation/site-header";
import { SiteFooter } from "@/components/shared/navigation/site-footer";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <div id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
