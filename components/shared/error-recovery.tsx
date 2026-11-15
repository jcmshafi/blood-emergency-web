import { TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export function ErrorRecovery({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-5 px-5 py-16">
      <TriangleAlert aria-hidden="true" className="size-10 text-primary" />
      <p className="text-sm font-semibold text-primary">Blood Emergency</p>
      <h1 className="text-3xl font-bold tracking-tight">
        We couldn’t load this page
      </h1>
      <p className="text-muted-foreground">
        Something went wrong. Try again, or return home and continue from there.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        {/* Full navigation escapes a potentially broken router tree. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonVariants({ variant: "outline" })}>
          Return home
        </a>
      </div>
    </main>
  );
}
