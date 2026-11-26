"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

const steps = ["Patient details", "Hospital and contact", "Review and submit"];
const patientFields = ["patientName", "bloodGroup", "unitsNeeded", "urgency"] as const;
const hospitalFields = ["hospitalName", "hospitalAddress", "latitude", "longitude", "contactNumber", "notes"] as const;
const labels: Record<keyof CreateRequestValues, string> = {
  patientName: "Patient name", bloodGroup: "Blood group", unitsNeeded: "Units needed", urgency: "Urgency",
  hospitalName: "Hospital name", hospitalAddress: "Hospital address", latitude: "Latitude", longitude: "Longitude", contactNumber: "Contact number", notes: "Notes",
};

export function CreateRequestWizard({ context = recipientContext }: { context?: RequestContext }) {
  "use no memo";
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [created, setCreated] = useState<string>();
  const lock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useForm<CreateRequestValues>({ resolver: zodResolver(createRequestSchema), defaultValues: {
    patientName: "", unitsNeeded: 1, urgency: "NORMAL", hospitalName: "", hospitalAddress: "", contactNumber: "", notes: "",
  } });
  function move(next: number) { setStep(next); setMessage(""); setTimeout(() => heading.current?.focus(), 0); }
  async function next() {
    if (await form.trigger(step === 0 ? patientFields : hospitalFields, { shouldFocus: true })) move(step + 1);
  }
  async function submit(values: CreateRequestValues) {
    if (lock.current || uncertain) return;
    lock.current = true;
    setMessage("");
    try {
      const result = await browserApi(context.api, createdRequestSchema, { method: "POST", body: values });
      setCreated(result.data.id);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, [...patientFields, ...hospitalFields]);
        const fields = Object.keys(mapped.fieldErrors) as (keyof CreateRequestValues)[];
        if (fields.length) {
          setStep(patientFields.some(field => fields.includes(field)) ? 0 : 1);
          for (const field of fields) form.setError(field, { message: mapped.fieldErrors[field] });
          setTimeout(() => form.setFocus(fields[0]), 0);
        }
        setMessage(error.message);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage(`We could not confirm the result. Check ${context.listLabel} before starting another request to avoid a duplicate.`);
      }
    }
  }
  if (created) return <section className="space-y-5 rounded-2xl border bg-card p-6" role="status">
    <h2 className="text-2xl font-bold">Request created</h2>
    <p>The request has been saved. You can find it in {context.listLabel}.</p>
    <div className="flex flex-wrap gap-3"><Link className={buttonVariants()} href={`${context.base}/${created}`}>{context.owner ? "View my request" : "View request"}</Link><Link className={buttonVariants({ variant: "outline" })} href={context.base}>{context.listLabel}</Link></div>
  </section>;
  const pending = form.formState.isSubmitting;
  return <form noValidate onSubmit={event => {
    if (step < 2) { event.preventDefault(); void next(); }
    else void form.handleSubmit(submit)(event);
  }} className="space-y-6">
    <ol aria-label="Request creation progress" className="grid gap-3 sm:grid-cols-3">{steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={`rounded-lg border p-3 text-sm ${step === index ? "border-primary bg-accent font-semibold" : "text-muted-foreground"}`}>{index + 1}. {label}</li>)}</ol>
    <section className="rounded-2xl border bg-card p-5 sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="mb-6 text-xl font-semibold">{steps[step]}</h2>
      <fieldset disabled={pending || uncertain} className="grid gap-5 sm:grid-cols-2">
        {step < 2 ? (step === 0 ? patientFields : hospitalFields).map(name => <FormField key={name} id={name} label={labels[name]} required={name !== "notes"} error={form.formState.errors[name]?.message} hint={name === "latitude" ? "Hospital latitude, between -90 and 90" : name === "longitude" ? "Hospital longitude, between -180 and 180" : undefined}>
          {attrs => name === "bloodGroup" || name === "urgency" ? <select {...attrs} {...form.register(name)} className="h-11 w-full rounded-md border bg-card px-3">
            {name === "bloodGroup" ? <><option value="">Choose blood group</option>{Object.entries(bloodGroupLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</> : ["NORMAL", "URGENT", "CRITICAL"].map(value => <option key={value} value={value}>{value}</option>)}
          </select> : name === "notes" ? <textarea {...attrs} {...form.register(name)} rows={3} className="w-full rounded-md border bg-card p-3" /> : <Input {...attrs} {...form.register(name, ["unitsNeeded", "latitude", "longitude"].includes(name) ? { valueAsNumber: true } : {})} type={["unitsNeeded", "latitude", "longitude"].includes(name) ? "number" : name === "contactNumber" ? "tel" : "text"} step={name === "unitsNeeded" ? "1" : "any"} />}
        </FormField>) : <dl className="space-y-4 sm:col-span-2">{Object.entries(form.getValues()).map(([name, value]) => <div key={name} className="grid gap-1 border-b pb-3 sm:grid-cols-2"><dt className="text-sm text-muted-foreground">{labels[name as keyof CreateRequestValues]}</dt><dd className="break-words font-medium">{name === "bloodGroup" ? bloodGroupLabels[value as keyof typeof bloodGroupLabels] : String(value || (value === 0 ? "0" : "Not provided"))}</dd></div>)}</dl>}
      </fieldset>
      {step === 2 && <p className="mt-5 text-sm text-muted-foreground">Patient and hospital information will appear publicly. Contact details, coordinates and notes are restricted to authorized workspaces.</p>}
    </section>
    {message && <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">{message}</p>}
    <div className="flex flex-wrap gap-3">
      {step > 0 && <Button type="button" variant="outline" disabled={pending || uncertain} onClick={() => move(step - 1)}>Back</Button>}
      <Button type="submit" disabled={pending || uncertain}>{pending ? "Creating request..." : step === 2 ? "Create request" : "Continue"}</Button>
      <Link className={buttonVariants({ variant: "outline" })} href={context.base}>{uncertain ? `Check ${context.listLabel}` : "Cancel"}</Link>
    </div>
  </form>;
}
