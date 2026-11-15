import Link from "next/link";
import { Droplets } from "lucide-react";
import { PublicNavigation } from "./public-navigation";

export function SiteHeader() {
  return (
    <header className="border-b bg-card">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Blood Emergency home"
          className="flex min-h-11 items-center gap-2 rounded-md text-base font-semibold tracking-tight sm:text-lg"
        >
          <Droplets
            aria-hidden="true"
            className="size-6 shrink-0 text-primary"
          />
          <span>Blood Emergency</span>
        </Link>
        <PublicNavigation />
      </div>
    </header>
  );
}
