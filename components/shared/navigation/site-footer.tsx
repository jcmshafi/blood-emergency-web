import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-semibold">Blood Donation & Emergency Assistance</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Connecting donors and recipients through community support.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-1">
          <Link
            href="/requests"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary hover:bg-accent"
          >
            Blood requests
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary hover:bg-accent"
          >
            How it works
          </Link>
          <Link
            href="/about"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary hover:bg-accent"
          >
            About
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary hover:bg-accent"
          >
            Home
          </Link>
        </nav>
      </div>
    </footer>
  );
}
