"use client";
import { useRef, useState } from "react";
import { AlertDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { browserApi } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { createdRequestSchema } from "./create-contract";
import { recipientContext, type RequestContext } from "./context";

function RequestAction({ id, action, context }: { id: string; action: "cancel" | "delete"; context: RequestContext }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const deleting = action === "delete";
  const title = deleting ? "Delete request" : "Cancel request";
  async function confirm() {
    if (lock.current) return;
    lock.current = true; setPending(true); setMessage("");
    try {
      await browserApi(`${context.api}/${id}${deleting ? "" : "/cancel"}`, createdRequestSchema, {
        method: deleting ? "DELETE" : "POST", body: { confirm: action },
      });
      window.location.assign(deleting ? context.base : `${context.base}/${id}`);
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        setMessage(error.message); lock.current = false;
      } else {
        setUncertain(true);
        setMessage("We could not confirm the result. Check the request list before trying again.");
      }
    }
  }
  return <AlertDialog.Root open={open} onOpenChange={value => { if (!pending) { setOpen(value); if (!uncertain) setMessage(""); } }}>
    <AlertDialog.Trigger asChild><Button variant="outline">{title}</Button></AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl" onEscapeKeyDown={event => { if (pending) event.preventDefault(); }}>
        <AlertDialog.Title className="text-xl font-semibold">{title}?</AlertDialog.Title>
        <AlertDialog.Description className="mt-3 text-sm leading-6 text-muted-foreground">
          {deleting ? `This removes the request from public discovery and ${context.owner ? "your active request list" : "active lists"}. You cannot restore it from this app. Historical records are retained.` : `This marks the request as cancelled and stops new donor acceptances. It remains visible in ${context.owner ? "your request history" : "the request list"}.`}
          {" "}Existing donor assignments are not cancelled by this action.
        </AlertDialog.Description>
        {message && <p role="alert" className="mt-4 text-sm text-destructive">{message}</p>}
        {pending && <p role="status" className="mt-4 text-sm">{deleting ? "Deleting request..." : "Cancelling request..."}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <AlertDialog.Cancel asChild><Button variant="outline" disabled={pending}>Keep request</Button></AlertDialog.Cancel>
          {uncertain ? <Button variant="outline" onClick={() => window.location.assign(context.base)}>Check {context.listLabel}</Button> : <Button variant="destructive" disabled={pending} onClick={() => void confirm()}>Confirm {action}</Button>}
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}
export function RequestActions({ id, cancelled, context = recipientContext }: { id: string; cancelled: boolean; context?: RequestContext }) {
  return <section aria-labelledby="request-actions" className="rounded-2xl border p-5 sm:p-7">
    <h2 id="request-actions" className="text-xl font-semibold">Manage request</h2>
    <p className="mt-2 text-sm text-muted-foreground">Review the effect of each action before confirming.</p>
    <div className="mt-5 flex flex-wrap gap-3">{!cancelled && <RequestAction id={id} action="cancel" context={context} />}<RequestAction id={id} action="delete" context={context} /></div>
  </section>;
}
