import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Droplets,
  HeartHandshake,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  title: "How It Works",
  description:
    "Explore the donor and recipient journeys: create an account, share the right details and coordinate blood donation through your workspace.",
  alternates: { canonical: "/how-it-works" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Blood Emergency",
    title: "How It Works | Blood Emergency",
    description:
      "Explore the donor and recipient journeys: create an account, share the right details and coordinate blood donation through your workspace.",
    url: "/how-it-works",
  },
};

const journeys = [
  {
    id: "recipients",
    title: "I need a donor",
    role: "Recipient",
    Icon: HeartHandshake,
    intro:
      "Start with a clear request so people can understand where help is needed.",
    steps: [
      {
        title: "Join as a recipient",
        text: "Create your account and choose Recipient in the registration form. Your workspace is where you manage your activity.",
      },
      {
        title: "Prepare the request details",
        text: "Gather the patient name, blood group, number of units, hospital location and a contact number before creating a request.",
      },
      {
        title: "Coordinate and keep the request current",
        text: "Use your workspace to follow donor assignments and update the request as its needs change.",
      },
    ],
    action: "Create a recipient account",
  },
  {
    id: "donors",
    title: "I want to donate",
    role: "Donor",
    Icon: Droplets,
    intro:
      "Make your willingness to help visible and keep your information ready.",
    steps: [
      {
        title: "Join as a donor",
        text: "Create your account and choose Donor in the registration form. Add your blood group when you register.",
      },
      {
        title: "Keep your profile up to date",
        text: "Your blood group, location and availability help support relevant donor coordination. Review those details in your workspace.",
      },
      {
        title: "Follow through from your workspace",
        text: "Review request information, coordinate an assignment and keep track of your donation activity.",
      },
    ],
    action: "Create a donor account",
  },
];

const questions = [
  {
    question: "Can I view requests before joining?",
    answer:
      "Yes. The home page shows a preview of recent open requests, including the blood group, hospital and requested units. Sign in to access your own workspace.",
  },
  {
    question: "Which role should I choose?",
    answer:
      "Choose Recipient if you are coordinating a blood request. Choose Donor if you want to offer help. Administrator accounts are managed separately and are not available through public registration.",
  },
  {
    question: "What can other visitors see?",
    answer:
      "Public previews show request essentials such as the patient name, blood group, requested units, hospital details and urgency. Account information, contact numbers and donor assignments are excluded from public request responses.",
  },
  {
    question: "Does posting a request guarantee a donor?",
    answer:
      "A request helps communicate a need to the community. Donor availability and coordination determine whether support can be arranged; posting a request does not guarantee a match.",
  },
];

export default function HowItWorksPage() {
  return (
    <main>
      <section className="border-b bg-gradient-to-br from-accent/60 via-background to-background">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            How it works
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            From a shared need to a coordinated next step.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            Choose the journey that fits you. A few clear details help
            recipients and donors start from the same understanding.
          </p>
          <nav
            aria-label="Choose your journey"
            className="mt-8 flex flex-wrap gap-3"
          >
            <a href="#recipients" className={buttonVariants({ size: "lg" })}>
              I need a donor <HeartHandshake aria-hidden="true" />
            </a>
            <a
              href="#donors"
              className={buttonVariants({ size: "lg", variant: "outline" })}
            >
              I want to donate <Droplets aria-hidden="true" />
            </a>
          </nav>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 lg:grid-cols-2">
        {journeys.map(({ id, title, role, Icon, intro, steps, action }) => (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-heading`}
            className="flex scroll-mt-6 flex-col rounded-3xl border bg-card p-6 sm:p-9"
          >
            <div className="flex items-center gap-3 text-primary">
              <Icon aria-hidden="true" className="size-7" />
              <p className="text-sm font-semibold uppercase tracking-widest">
                For {role.toLowerCase()}s
              </p>
            </div>
            <h2
              id={`${id}-heading`}
              className="mt-5 text-3xl font-bold tracking-tight"
            >
              {title}
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">{intro}</p>
            <ol className="my-8 space-y-7">
              {steps.map(({ title: stepTitle, text }, index) => (
                <li key={stepTitle} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{stepTitle}</h3>
                    <p className="mt-2 leading-7 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <Link
              href="/register"
              className={buttonVariants({
                className: "mt-auto",
                variant: id === "donors" ? "outline" : "primary",
              })}
            >
              {action} <ArrowRight aria-hidden="true" />
            </Link>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Choose {role} in the registration form.
            </p>
          </section>
        ))}
      </div>

      <section aria-labelledby="admin-heading" className="border-y bg-muted/40">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 sm:flex-row sm:items-start sm:px-8">
          <ShieldCheck
            aria-hidden="true"
            className="size-8 shrink-0 text-primary"
          />
          <div className="max-w-3xl">
            <h2 id="admin-heading" className="text-xl font-semibold">
              Administrators help keep the community organised.
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Administrators oversee requests and platform activity and manage
              account access. If you already have an administrator account,{" "}
              <Link
                href="/login"
                className="font-medium text-primary underline underline-offset-4"
              >
                sign in to your workspace
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="questions-heading"
        className="mx-auto max-w-3xl px-5 py-16 sm:px-8"
      >
        <h2
          id="questions-heading"
          className="text-3xl font-bold tracking-tight"
        >
          Before you get started
        </h2>
        <div className="mt-8 divide-y rounded-2xl border bg-card px-5 sm:px-7">
          {questions.map(({ question, answer }) => (
            <details key={question} className="py-2">
              <summary className="cursor-pointer rounded-md py-4 font-semibold">
                {question}
              </summary>
              <p className="pb-5 leading-7 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/#requests"
            className={buttonVariants({ variant: "outline" })}
          >
            See current requests <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/login" className={buttonVariants()}>
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
