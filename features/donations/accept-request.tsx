"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "@/components/shared/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { acceptResultSchema, actionNotesSchema, type ActionNotesValues } from "./action-contract";

const subscribe = () => () => {};
type Outcome = "idle" | "accepted" | "uncertain";

/**
 * Donor acceptance. Nothing is assumed: the backend decides eligibility
 * (availability, cooldown, compatibility, capacity, duplicates) and its reason
 * is shown unchanged. Accepting reserves one unit of capacity; it is not a
 * completed donation until the assignment is completed from donation history.
 */
export function AcceptRequest({ requestId }: { requestId: string }) {
  "use no memo";
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  const [outcome, setOutcome] = useState<Outcome>("idle");
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const form = useForm<ActionNotesValues>({ resolver: zodResolver(actionNotesSchema), defaultValues: { notes: "" } });

  async function submit(values: ActionNotesValues) {
    if (lock.current) return;
    lock.current = true;
    setMessage("");
    setConflict(false);
    try {
      await browserApi(`/donor/requests/${requestId}/accept`, acceptResultSchema, {
        method: "POST",
        body: values.notes.trim() ? { notes: values.notes.trim() } : {},
      });
      setOutcome("accepted");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, ["notes"]);
        if (mapped.fieldErrors.notes) form.setError("notes", { message: mapped.fieldErrors.notes }, { shouldFocus: true });
        setMessage(mapped.formErrors[0] ?? error.message);
        setConflict(error.status === 409);
        lock.current = false;
      } else {
        setOutcome("uncertain");
        setMessage(
          "We could not confirm whether your acceptance was recorded. Check your donation history before trying again.",
        );
      }
    }
  }

  if (outcome === "accepted") {
    return (
      <div role="status" className="space-y-4">
        <p className="font-semibold">You accepted this request.</p>
        <p className="text-sm leading-6 text-muted-foreground">
          It is now in your history as Assigned. It counts as a completed donation only after you complete it there.
        </p>
        <Link href="/donor/history?status=ASSIGNED" className={buttonVariants()}>
          View assignment
        </Link>
      </div>
    );
  }
  const pending = form.formState.isSubmitting;
  return (
    <form
      noValidate
      aria-label="Accept this request"
      onSubmit={(event) => {
        void form.handleSubmit(submit)(event);
      }}
      className="space-y-4"
    >
      <p className="text-sm leading-6 text-muted-foreground">
        Accepting reserves one unit for you. You must be available, outside the 90-day cooldown and compatible with this
        blood group; the service confirms this when you accept.
      </p>
      <fieldset disabled={!hydrated || pending || outcome === "uncertain"}>
        <FormField
          id="accept-notes"
          label="Note for the recipient (optional)"
          hint="Up to 500 characters, e.g. when you can arrive."
          error={form.formState.errors.notes?.message}
        >
          {(attrs) => (
            <textarea {...attrs} {...form.register("notes")} rows={3} className="w-full rounded-md border bg-card p-3" />
          )}
        </FormField>
      </fieldset>
      {message && (
        <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={!hydrated || pending || outcome === "uncertain"}>
          {pending ? "Accepting..." : "Accept this request"}
        </Button>
        {(conflict || outcome === "uncertain") && (
          <Link href="/donor/history" className={buttonVariants({ variant: "outline" })}>
            Check my donation history
          </Link>
        )}
      </div>
    </form>
  );
}
