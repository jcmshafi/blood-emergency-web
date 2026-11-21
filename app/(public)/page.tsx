import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Droplets,
  HeartHandshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { HomePreviewSkeleton } from "@/features/requests/home-preview-skeleton";
import { HomeRequestPreview } from "@/features/requests/home-request-preview";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  title: "Connect with blood donors",
  description:
    "Find current blood requests and connect with donors. Join Blood Emergency to coordinate blood donation and hospital support.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Blood Emergency",
    title: "Connect with blood donors | Blood Emergency",
    description:
      "Find current blood requests and connect with donors. Join Blood Emergency to coordinate blood donation and hospital support.",
    url: "/",
  },
};

export default function Home() {
  return (
    <main>
      <section className="border-b bg-gradient-to-br from-accent/60 via-background to-background">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Droplets aria-hidden="true" className="size-5" /> A community
              ready to help
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Someone needs blood.
              <br />
              <span className="text-primary">You can be their connection.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              Bring a request, a willing donor, and the right hospital together.
              Coordinate help with Blood Emergency, one connection at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={buttonVariants({ size: "lg" })}>
                Join the community <ArrowRight aria-hidden="true" />
              </Link>
              <a
                href="#requests"
                className={buttonVariants({ size: "lg", variant: "outline" })}
              >
                See current requests
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Already a member?{" "}
              <Link
                href="/login"
                className="font-medium text-primary underline underline-offset-4"
              >
                Sign in to your workspace
              </Link>
            </p>
          </div>
          <aside
            aria-label="Ways to help"
            className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
          >
            <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <HeartHandshake aria-hidden="true" className="size-8" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Help starts with a connection.
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Whether you need a donor or want to offer your time, there is a
              place for you here.
            </p>
            <ul className="mt-7 space-y-5">
              {[
                {
                  Icon: Droplets,
                  title: "For recipients",
                  text: "Share your blood group needs and hospital details.",
                },
                {
                  Icon: MapPin,
                  title: "For donors",
                  text: "Keep your profile ready and coordinate where to help.",
                },
                {
                  Icon: ShieldCheck,
                  title: "Stay in control",
                  text: "Manage your activity through your own workspace.",
                },
              ].map(({ Icon, title, text }) => (
                <li key={title} className="flex gap-3">
                  <Icon
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-primary"
                  />
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
      <section
        id="requests"
        aria-labelledby="requests-heading"
        className="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 sm:px-8"
      >
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          From the community
        </p>
        <h2
          id="requests-heading"
          className="mt-3 text-3xl font-bold tracking-tight"
        >
          Recent open requests
        </h2>
        <p className="mb-8 mt-3 max-w-2xl leading-7 text-muted-foreground">
          A preview of the latest requests seeking support. Sign in to your
          donor workspace to continue coordinating help.
        </p>
        <Suspense fallback={<HomePreviewSkeleton />}>
          <HomeRequestPreview />
        </Suspense>
      </section>
      <section aria-labelledby="steps-heading" className="border-y bg-muted/40">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <h2 id="steps-heading" className="text-3xl font-bold tracking-tight">
            A clear path to getting involved
          </h2>
          <ol className="mt-9 grid gap-8 md:grid-cols-3">
            {[
              [
                "Create your account",
                "Join as a donor or recipient and set up your workspace.",
              ],
              [
                "Share what matters",
                "Recipients describe their needs. Donors keep their profile and availability current.",
              ],
              [
                "Coordinate your next step",
                "Use your workspace to follow requests and stay informed as support progresses.",
              ],
            ].map(([title, text], index) => (
              <li key={title}>
                <span
                  aria-hidden="true"
                  className="text-sm font-bold text-primary"
                >
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <h2 className="text-3xl font-bold tracking-tight">
          Be ready when someone reaches out.
        </h2>
        <p className="mt-4 leading-7 text-muted-foreground">
          Start with an account. A willingness to help can become someone else’s
          next step forward.
        </p>
        <Link
          href="/register"
          className={buttonVariants({ size: "lg", className: "mt-7" })}
        >
          Get started <ArrowRight aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
