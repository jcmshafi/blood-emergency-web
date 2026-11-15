import { Droplets, HeartHandshake, MapPin } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-primary">
        Blood donation & emergency assistance
      </p>
      <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
        A connection that can make a difference.
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
        Blood Emergency brings donors and recipients together to coordinate
        blood requests and emergency assistance.
      </p>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {[
          {
            icon: Droplets,
            title: "Blood requests",
            description:
              "Communicate blood group needs and hospital details in one place.",
          },
          {
            icon: HeartHandshake,
            title: "Donor coordination",
            description:
              "Connect a willingness to help with people seeking a donor.",
          },
          {
            icon: MapPin,
            title: "Emergency assistance",
            description:
              "Coordinate support around the location of a blood request.",
          },
        ].map(({ icon: Icon, title, description }) => (
          <section key={title} className="rounded-xl border bg-card p-6">
            <Icon aria-hidden="true" className="mb-5 size-7 text-primary" />
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 leading-7 text-muted-foreground">
              {description}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
