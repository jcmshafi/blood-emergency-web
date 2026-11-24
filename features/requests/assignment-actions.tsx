"use client";
import { useRef, useState } from "react";
import { AlertDialog } from "radix-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { assignmentNotesSchema, assignmentResultSchema } from "./assignment-contract";

function AssignmentAction({ requestId, assignmentId, status }: { requestId: string; assignmentId: string; status: "COMPLETED" | "CANCELLED" }) {
  "use no memo";
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const complete = status === "COMPLETED";
  const title = complete ? "Complete donation" : "Cancel assignment";
  const form = useForm({ resolver: zodResolver(assignmentNotesSchema), defaultValues: { notes: "" } });
  async function submit(values: { notes: string }) {
    if (lock.current) return;
    lock.current = true; setPending(true); setMessage("");
    try {
      const result = await browserApi(`/blood-requests/${requestId}/assignments/${assignmentId}`, assignmentResultSchema, { method: "PATCH", body: { status, ...(values.notes ? { notes: values.notes } : {}) } });
      if (result.data.status !== status) throw new Error("Unexpected assignment state");
      // Reload the same URL to retain distance filters and discard stale snapshots.
      window.location.reload();
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const errors = normalizeFieldErrors(error, ["notes"]);
        if (errors.fieldErrors.notes) form.setError("notes", { message: errors.fieldErrors.notes }, { shouldFocus: true });
        setMessage(error.message); lock.current = false;
      } else {
        setUncertain(true); setMessage("We could not confirm the result. Reload the request to check the assignment before trying again.");
      }
    }
  }
  return <AlertDialog.Root open={open} onOpenChange={value => { if (!pending) setOpen(value); }}>
    <AlertDialog.Trigger asChild><Button variant="outline">{title}</Button></AlertDialog.Trigger>
    <AlertDialog.Portal><AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl" onEscapeKeyDown={event => { if (pending) event.preventDefault(); }}>
        <AlertDialog.Title className="text-xl font-semibold">{title}?</AlertDialog.Title>
        <AlertDialog.Description className="mt-3 text-sm leading-6 text-muted-foreground">{complete ? "Confirm only after the donation has occurred. This records completion, updates the donor's donation history and starts their 90-day platform cooldown." : "This cancels the donor assignment and reduces filled capacity. The backend may reopen the request, including a previously cancelled request."} This assignment cannot be changed again after confirmation.</AlertDialog.Description>
        <form noValidate onSubmit={event => { void form.handleSubmit(submit)(event); }} className="mt-5 space-y-4">
          <fieldset disabled={pending || uncertain}><FormField id={`notes-${assignmentId}-${status}`} label="Notes (optional)" hint="Up to 500 characters. Leave blank to keep existing notes." error={form.formState.errors.notes?.message}>
            {attrs => <textarea {...attrs} {...form.register("notes")} rows={3} className="w-full rounded-md border bg-card p-3" />}
          </FormField></fieldset>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          {pending && <p role="status">Updating assignment...</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel asChild><Button variant="outline" disabled={pending}>Keep assignment</Button></AlertDialog.Cancel>
            {uncertain ? <Button variant="outline" onClick={() => window.location.reload()}>Reload request</Button> : <Button type="submit" disabled={pending} variant={complete ? "primary" : "destructive"}>{complete ? "Confirm completion" : "Confirm cancellation"}</Button>}
          </div>
        </form>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}
export function AssignmentActions({ requestId, assignmentId }: { requestId: string; assignmentId: string }) {
  return <div className="mt-5 flex flex-wrap gap-3"><AssignmentAction requestId={requestId} assignmentId={assignmentId} status="COMPLETED" /><AssignmentAction requestId={requestId} assignmentId={assignmentId} status="CANCELLED" /></div>;
}
