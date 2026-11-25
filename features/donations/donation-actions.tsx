"use client";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog } from "radix-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { queryKeys, type QueryIdentity } from "@/lib/query/keys";
import { actionNotesSchema, assignmentResultSchema, type ActionNotesValues } from "./action-contract";

type Identity = NonNullable<QueryIdentity>;
type Target = "COMPLETED" | "CANCELLED";

const copy: Record<Target, { title: string; confirm: string; keep: string; description: string }> = {
  COMPLETED: {
    title: "Complete donation",
    confirm: "Confirm completion",
    keep: "Not yet",
    description:
      "Confirm only after you have donated. This records a completed donation, marks you unavailable and starts your 90-day cooldown.",
  },
  CANCELLED: {
    title: "Cancel assignment",
    confirm: "Confirm cancellation",
    keep: "Keep assignment",
    description:
      "This releases the unit you reserved, so the request can be matched with another donor. Your cooldown is not affected.",
  },
};

function AssignmentAction({
  assignmentId,
  identity,
  status,
  onDone,
}: {
  assignmentId: string;
  identity: Identity;
  status: Target;
  onDone: () => void;
}) {
  "use no memo";
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const text = copy[status];
  const form = useForm<ActionNotesValues>({ resolver: zodResolver(actionNotesSchema), defaultValues: { notes: "" } });

  async function submit(values: ActionNotesValues) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      const result = await browserApi(`/donor/assignments/${assignmentId}`, assignmentResultSchema, {
        method: "PATCH",
        body: { status, ...(values.notes.trim() ? { notes: values.notes.trim() } : {}) },
      });
      if (result.data.status !== status) throw new Error("Unexpected assignment state");
      // Completion changes availability and cooldown, so drop the cached profile
      // snapshot (identity-scoped) before the server data is refreshed.
      client.removeQueries({ queryKey: queryKeys.private(identity, "donor-profile") });
      setOpen(false);
      onDone();
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, ["notes"]);
        if (mapped.fieldErrors.notes) form.setError("notes", { message: mapped.fieldErrors.notes }, { shouldFocus: true });
        setMessage(mapped.formErrors[0] ?? error.message);
        // The assignment may already be terminal (changed elsewhere): offer a fresh read.
        setStale(!mapped.fieldErrors.notes);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage("We could not confirm the result. Refresh your history to check the assignment before trying again.");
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
        <Button variant={status === "COMPLETED" ? "primary" : "outline"}>{text.title}</Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content
          className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <AlertDialog.Title className="text-xl font-semibold">{text.title}?</AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-6 text-muted-foreground">
            {text.description} This cannot be changed again after confirmation.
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
                id={`donor-notes-${assignmentId}-${status}`}
                label="Notes (optional)"
                hint="Up to 500 characters. Leave blank to keep existing notes."
                error={form.formState.errors.notes?.message}
              >
                {(attrs) => (
                  <textarea {...attrs} {...form.register("notes")} rows={3} className="w-full rounded-md border bg-card p-3" />
                )}
              </FormField>
            </fieldset>
            {message && (
              <p role="alert" className="text-sm text-destructive">
                {message}
              </p>
            )}
            {pending && <p role="status">Updating assignment...</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" disabled={pending}>
                  {text.keep}
                </Button>
              </AlertDialog.Cancel>
              {uncertain || stale ? (
                <Button
                  variant="outline"
                  onClick={() => window.location.reload()}
                >
                  Refresh history
                </Button>
              ) : (
                <Button type="submit" disabled={pending} variant={status === "COMPLETED" ? "primary" : "destructive"}>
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

/** Shown only for ASSIGNED rows; completed and cancelled assignments are final. */
export function DonationActions({ assignmentId, identity }: { assignmentId: string; identity: Identity }) {
  const [done, setDone] = useState(false);
  // Reload the same URL (filters and page are in the query string) so every server-rendered
  // total, eligibility and capacity value is re-read. router.refresh() was not reliable
  // enough here: it could leave a just-changed assignment on screen with its old status.
  const finish = () => {
    setDone(true);
    window.location.reload();
  };
  if (done) {
    return (
      <p role="status" className="mt-5 text-sm text-muted-foreground">
        Assignment updated. Refreshing your history...
      </p>
    );
  }
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <AssignmentAction assignmentId={assignmentId} identity={identity} status="COMPLETED" onDone={finish} />
      <AssignmentAction assignmentId={assignmentId} identity={identity} status="CANCELLED" onDone={finish} />
    </div>
  );
}
