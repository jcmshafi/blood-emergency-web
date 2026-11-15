"use client";
import { useEffect, useRef } from "react";
import { recoverServerSession } from "@/lib/auth/session-client";
import { buttonVariants } from "@/components/ui/button";

export function SessionRecovery({
  returnTo,
  expired = false,
}: {
  returnTo: string;
  expired?: boolean;
}) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void recoverServerSession(returnTo, expired);
  }, [returnTo, expired]);
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-2xl font-bold">
        {expired ? "Your session has expired" : "Restoring your session"}
      </h1>
      <p role="status" className="my-5 text-muted-foreground">
        {expired
          ? "Returning to login…"
          : "Checking your session. This will only take a moment."}
      </p>
      {/* A full navigation escapes any failed application state. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={buttonVariants({ variant: "outline" })}>
        Return home
      </a>
    </main>
  );
}
