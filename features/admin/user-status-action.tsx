"use client";
import { useRef, useState } from "react";
import { AlertDialog } from "radix-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { moderationResultSchema, reasonFormSchema, type ReasonFormValues, type UserStatus } from "./users-contract";

const copy = {
  BLOCKED: {
    trigger: "Block",
    title: "Block user",
    confirm: "Confirm block",
    description:
      "The user keeps their data but is refused access to every protected action, including with a session that is already open. The action is recorded in the audit log.",
  },
  ACTIVE: {
    trigger: "Unblock",
    title: "Unblock user",
    confirm: "Confirm unblock",
    description: "The user regains access to their workspace. The action is recorded in the audit log.",
  },
} as const;

/** Confirmed block/unblock. Moderation is never optimistic: the row changes only after the service confirms. */
export function UserStatusAction({ userId, name, target }: { userId: string; name: string; target: UserStatus }) {
  "use no memo";
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const text = copy[target];
  const form = useForm<ReasonFormValues>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: "" } });

  async function submit(values: ReasonFormValues) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      const reason = values.reason.trim();
      const result = await browserApi(`/admin/users/${userId}/status`, moderationResultSchema, {
        method: "PATCH",
        body: { status: target, ...(reason ? { reason } : {}) },
      });
      if (result.data.status !== target) throw new Error("Unexpected user status");
      // Reload the same URL (filters and page are in the query string) so every row is re-read.
      window.location.reload();
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, ["reason"]);
        if (mapped.fieldErrors.reason) form.setError("reason", { message: mapped.fieldErrors.reason }, { shouldFocus: true });
        setMessage(mapped.formErrors[0] ?? error.message);
        setStale(!mapped.fieldErrors.reason && error.status !== 403);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage("We could not confirm the result. Refresh the list to check the user's status before trying again.");
      }
    }
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!pending) setOpen(value);
      }}
    >
      <AlertDialog.Trigger asChild>
        <Button variant={target === "BLOCKED" ? "outline" : "secondary"} size="sm" aria-label={`${text.trigger} ${name}`}>
          {text.trigger}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content
          className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <AlertDialog.Title className="text-xl font-semibold">
            {text.title}: {name}?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-6 text-muted-foreground">
            {text.description}
          </AlertDialog.Description>
          <form
            noValidate
            onSubmit={(event) => {
              void form.handleSubmit(submit)(event);
            }}
            className="mt-5 space-y-4"
          >
            <fieldset disabled={pending || uncertain || stale}>
              <FormField
                id={`reason-${userId}-${target}`}
                label="Reason (optional)"
                hint="Up to 500 characters. Stored in the audit log."
                error={form.formState.errors.reason?.message}
              >
                {(attrs) => (
                  <textarea {...attrs} {...form.register("reason")} rows={3} className="w-full rounded-md border bg-card p-3" />
                )}
              </FormField>
            </fieldset>
            {message && (
              <p role="alert" className="text-sm text-destructive">
                {message}
              </p>
            )}
            {pending && <p role="status">Updating user...</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" disabled={pending}>
                  Cancel
                </Button>
              </AlertDialog.Cancel>
              {uncertain || stale ? (
                <Button variant="outline" onClick={() => window.location.reload()}>
                  Refresh list
                </Button>
              ) : (
                <Button type="submit" disabled={pending} variant={target === "BLOCKED" ? "destructive" : "primary"}>
                  {text.confirm}
                </Button>
              )}
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
