import type { ReactNode } from "react";
import Link from "next/link";
import { Droplet } from "lucide-react";

export function AuthPageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(25rem,0.85fr)]">
      <section className="hidden flex-col justify-between bg-primary px-10 py-9 text-primary-foreground lg:flex xl:px-16 xl:py-12">
        <Link href="/" className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15">
            <Droplet aria-hidden="true" className="size-5 fill-current" />
          </span>
          Blood Emergency
        </Link>
        <div className="max-w-xl pb-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">
            Care starts with connection
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">
            Support that brings donors and recipients closer.
          </h1>
          <p className="mt-5 max-w-lg leading-7 text-white/80">
            Sign in to coordinate blood requests and help your community respond
            when time matters.
          </p>
        </div>
        <p className="text-sm text-white/70">A safer way to coordinate help.</p>
      </section>
      <section className="flex min-h-dvh items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 inline-flex items-center gap-2 font-bold lg:hidden">
            <Droplet aria-hidden="true" className="size-5 fill-primary text-primary" />
            Blood Emergency
          </Link>
          <p className="text-sm font-semibold text-primary">{eyebrow}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">{title}</h2>
          <p className="mt-3 leading-6 text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
