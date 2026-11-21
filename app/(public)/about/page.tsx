import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Droplets,
  HeartHandshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  title: "About",
  description:
    "Learn how Blood Emergency brings donors and recipients together to coordinate blood requests and community support.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Blood Emergency",
    title: "About | Blood Emergency",
    description:
      "Learn how Blood Emergency brings donors and recipients together to coordinate blood requests and community support.",
    url: "/about",
  },
};

const principles = [
  {
    Icon: Droplets,
    title: "Clear needs",
    description:
      "Blood group, requested units and hospital details give the community a clear starting point for offering help.",
  },
  {
    Icon: MapPin,
    title: "Practical coordination",
    description:
      "A request connects a need with a place. Sharing hospital information helps people plan the next conversation.",
  },
  {
    Icon: ShieldCheck,
    title: "Respect for personal information",
    description:
      "Public request previews show the essentials. Account information, contact details and donor assignments stay out of public request responses.",
  },
];

export default function AboutPage() {
  return (
    <main>
      <section className="border-b bg-gradient-to-br from-accent/60 via-background to-background">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">
              About Blood Emergency
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              A community built around the willingness to help.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Finding support starts with making a need visible. Blood Emergency
              brings blood requests and people willing to donate into one shared
              space.
            </p>
          </div>
          <aside
            aria-labelledby="purpose-heading"
            className="rounded-3xl border bg-card p-7 shadow-sm sm:p-9"
          >
            <HeartHandshake
              aria-hidden="true"
              className="size-10 text-primary"
            />
            <h2
              id="purpose-heading"
              className="mt-6 text-2xl font-semibold tracking-tight"
            >
              Make the next connection easier.
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Our purpose is to help recipients communicate what they need and
              help donors find a way to get involved, with clear information and
              a place to coordinate.
            </p>
          </aside>
        </div>
      </section>

      <section
        aria-labelledby="community-heading"
        className="mx-auto max-w-7xl px-5 py-16 sm:px-8"
      >
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          People at the centre
        </p>
        <h2
          id="community-heading"
          className="mt-3 text-3xl font-bold tracking-tight"
        >
          Different roles. A shared purpose.
        </h2>
        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Recipients",
              text: "Share a blood request with the details that matter: the patient, blood group, required units and hospital. A clear request helps others understand the need.",
            },
            {
              title: "Donors",
              text: "Offer your willingness to help. Your blood group, location and availability provide a starting point for coordinating a donation.",
            },
            {
              title: "Administrators",
              text: "Support the community by overseeing platform activity, reviewing requests and managing account access.",
            },
          ].map(({ title, text }) => (
            <article
              key={title}
              className="rounded-2xl border bg-card p-6 sm:p-7"
            >
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className="mt-3 leading-7 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="principles-heading"
        className="border-y bg-muted/40"
      >
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <h2
            id="principles-heading"
            className="text-3xl font-bold tracking-tight"
          >
            What guides the platform
          </h2>
          <div className="mt-9 grid gap-9 md:grid-cols-3">
            {principles.map(({ Icon, title, description }) => (
              <div key={title}>
                <Icon aria-hidden="true" className="size-7 text-primary" />
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-3 leading-7 text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <h2 className="text-3xl font-bold tracking-tight">
          Take your first step into the community.
        </h2>
        <p className="mt-4 leading-7 text-muted-foreground">
          Join as a donor or recipient, or explore the latest open requests on
          our home page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/register" className={buttonVariants({ size: "lg" })}>
            Join the community <ArrowRight aria-hidden="true" />
          </Link>
          <Link
            href="/#requests"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            See current requests
          </Link>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
