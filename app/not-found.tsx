import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center gap-5 px-5 py-16">
      <p className="text-sm font-semibold text-primary">
        Blood Emergency · 404
      </p>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        This page may have moved, or the address may be incorrect. Return home
        to find your way.
      </p>
      <Link href="/" className={buttonVariants()}>
        Return home
      </Link>
    </main>
  );
}
