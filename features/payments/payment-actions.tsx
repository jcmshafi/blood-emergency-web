"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { browserApi } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { paymentStateSchema } from "./records";

const subscribe = () => () => {};
// A full reload, not router.refresh(): an in-place refresh was seen to leave "Pending" on screen
// after the backend had already confirmed a final status.
const showFinalStatus = () => window.location.reload();
export const POLL_INTERVAL_MS = 5_000;
export const POLL_ATTEMPTS = 6;

/**
 * Re-checks a pending payment a bounded number of times (every 5s, about 30s), then waits for the
 * user. A rejected or rate-limited check stops the automatic loop. The page is then reloaded so
 * it shows the backend record once the status changes.
 */
export function PendingPaymentActions({ paymentId }: { paymentId: string }) {
  "use no memo";
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  const [attempts, setAttempts] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [busy, setBusy] = useState<"" | "check" | "cancel">("");
  const [message, setMessage] = useState("");
  const automatic = !stopped && attempts < POLL_ATTEMPTS;

  const check = useCallback(async () => {
    try {
      const result = await browserApi(`/payments/${paymentId}`, paymentStateSchema);
      if (result.data.status !== "PENDING") {
        setStopped(true);
        showFinalStatus();
      }
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        setStopped(true);
        setMessage(error.status === 429 ? "Too many checks. Please wait a few minutes, then check again." : error.message);
      } else {
        setMessage("We could not check the payment just now.");
      }
    }
  }, [paymentId]);

  useEffect(() => {
    if (!automatic || busy) return;
    const timer = window.setTimeout(() => {
      if (lock.current) return;
      lock.current = true;
      void check().finally(() => {
        lock.current = false;
        setAttempts((count) => count + 1);
      });
    }, POLL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [automatic, attempts, busy, check]);

  async function run(kind: "check" | "cancel") {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setMessage("");
    if (kind === "check") await check();
    else {
      try {
        const result = await browserApi(`/payments/${paymentId}/cancel`, paymentStateSchema, { method: "POST" });
        if (result.data.status === "PENDING") setMessage("Stripe has not confirmed a final status yet. Please check again shortly.");
        else {
          setStopped(true);
          showFinalStatus();
          return; // keep the buttons locked while the page reloads
        }
      } catch (error) {
        setMessage(error instanceof ApiError && error.status >= 400 && error.status < 500
          ? error.message
          : "We could not confirm the cancellation with Stripe. Check the payment status before trying again.");
      }
    }
    lock.current = false;
    setBusy("");
  }

  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-muted-foreground">
        {automatic ? "Checking for confirmation automatically…" : "Automatic checks have stopped. You can check again yourself."}
      </p>
      {message && <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={!hydrated || busy !== ""} onClick={() => void run("check")}>
          {busy === "check" ? "Checking..." : "Check status now"}
        </Button>
        <Button type="button" variant="outline" disabled={!hydrated || busy !== ""} onClick={() => void run("cancel")}>
          {busy === "cancel" ? "Cancelling..." : "Cancel this payment"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Cancelling closes the unpaid Stripe checkout. A payment Stripe has already received is never cancelled.</p>
    </div>
  );
}
