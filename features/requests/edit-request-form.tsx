"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { recipientContext, type RequestContext } from "./context";
import { createRequestSchema, createdRequestSchema, type CreateRequestValues } from "./create-contract";
import { bloodGroupLabels } from "./contracts";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";

const labels = {
  patientName: "Patient name", bloodGroup: "Blood group", unitsNeeded: "Units needed", urgency: "Urgency",
  hospitalName: "Hospital name", hospitalAddress: "Hospital address", latitude: "Latitude", longitude: "Longitude", contactNumber: "Contact number", notes: "Notes",
} satisfies Record<keyof CreateRequestValues, string>;
const fields = Object.keys(labels) as (keyof CreateRequestValues)[];
const subscribe = () => () => {};

export function EditRequestForm({ id, initialValues, context = recipientContext }: { id: string; initialValues: CreateRequestValues; context?: RequestContext }) {
  "use no memo";
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  const [message, setMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [saved, setSaved] = useState(false);
  const detail = `${context.base}/${id}`;
  const form = useForm<CreateRequestValues>({ resolver: zodResolver(createRequestSchema), defaultValues: initialValues });
  async function submit(values: CreateRequestValues) {
    if (lock.current) return;
    const payload = Object.fromEntries(fields.filter(field => values[field] !== initialValues[field]).map(field => [field, values[field]]));
    if (!Object.keys(payload).length) { setMessage("No changes to save."); return; }
    lock.current = true;
    setMessage("");
    try {
      await browserApi(`${context.api}/${id}`, createdRequestSchema, { method: "PATCH", body: payload });
      setSaved(true);
      // A fresh document also discards prefetched private detail/list snapshots.
      window.location.assign(detail);
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, fields);
        const invalid = fields.filter(field => mapped.fieldErrors[field]);
        for (const field of invalid) form.setError(field, { message: mapped.fieldErrors[field] });
        if (invalid[0]) form.setFocus(invalid[0]);
        setMessage(error.message);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage("We could not confirm whether your changes were saved. Check the current request before editing again.");
      }
    }
  }
  const pending = form.formState.isSubmitting || saved;
  return <form noValidate onSubmit={event => { void form.handleSubmit(submit)(event); }} className="space-y-6">
    <section className="rounded-2xl border bg-card p-5 sm:p-7">
      <h2 className="mb-6 text-xl font-semibold">Request details</h2>
      <fieldset disabled={!hydrated || pending || uncertain} className="grid gap-5 sm:grid-cols-2">
        {fields.map(name => <FormField key={name} id={name} label={labels[name]} required={name !== "notes"} error={form.formState.errors[name]?.message} hint={name === "latitude" ? "Between -90 and 90" : name === "longitude" ? "Between -180 and 180" : undefined}>
          {attrs => name === "bloodGroup" || name === "urgency" ? <select {...attrs} {...form.register(name)} className="h-11 w-full rounded-md border bg-card px-3">
            {name === "bloodGroup" ? Object.entries(bloodGroupLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>) : ["NORMAL", "URGENT", "CRITICAL"].map(value => <option key={value} value={value}>{value}</option>)}
          </select> : name === "notes" ? <textarea {...attrs} {...form.register(name)} rows={4} className="w-full rounded-md border bg-card p-3" /> : <Input {...attrs} {...form.register(name, ["unitsNeeded", "latitude", "longitude"].includes(name) ? { valueAsNumber: true } : {})} type={["unitsNeeded", "latitude", "longitude"].includes(name) ? "number" : name === "contactNumber" ? "tel" : "text"} step={name === "unitsNeeded" ? "1" : "any"} />}
        </FormField>)}
      </fieldset>
      <p className="mt-6 text-sm text-muted-foreground">Patient and hospital information appears publicly. Contact details, coordinates and notes stay in authorised workspaces.</p>
    </section>
    {message && <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">{message}</p>}
    {saved && <p role="status">Changes saved. Opening the request...</p>}
    <div className="flex flex-wrap gap-3">
      <Button type="submit" disabled={!hydrated || pending || uncertain}>{pending ? "Saving changes..." : "Save changes"}</Button>
      {uncertain ? <a href={detail} className={buttonVariants({ variant: "outline" })}>Check current request</a> : !pending && <Link href={detail} className={buttonVariants({ variant: "outline" })}>Cancel editing</Link>}
    </div>
  </form>;
}
