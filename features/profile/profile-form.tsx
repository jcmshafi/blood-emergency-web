"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { profileFields, profileFormSchema, type ProfileFormValues } from "./contracts";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";

const labels = { name: "Full name", phone: "Phone number", address: "Address" } satisfies Record<keyof ProfileFormValues, string>;
const subscribe = () => () => {};

export function ProfileForm({ initialValues }: { initialValues: ProfileFormValues }) {
  "use no memo";
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  // The last server-confirmed values; only differences are sent.
  const baseline = useRef(initialValues);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const form = useForm<ProfileFormValues>({ resolver: zodResolver(profileFormSchema), defaultValues: initialValues });

  async function submit(values: ProfileFormValues) {
    if (lock.current) return;
    setSaved(false);
    const next = { ...values, name: values.name.trim() };
    const payload = Object.fromEntries(profileFields.filter(field => next[field] !== baseline.current[field]).map(field => [field, next[field]]));
    if (!Object.keys(payload).length) { setMessage("No changes to save."); return; }
    lock.current = true;
    setMessage("");
    try {
      await browserApi("/users/me", z.unknown(), { method: "PATCH", body: payload });
      baseline.current = next;
      form.reset(next);
      setSaved(true);
      // Re-render server components so the workspace shell shows the saved name.
      router.refresh();
      lock.current = false;
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, profileFields);
        const invalid = profileFields.filter(field => mapped.fieldErrors[field]);
        for (const field of invalid) form.setError(field, { message: mapped.fieldErrors[field] });
        if (invalid[0]) form.setFocus(invalid[0]);
        setMessage(mapped.formErrors[0] ?? error.message);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage("We could not confirm whether your changes were saved. Reload to check your saved profile before editing again.");
      }
    }
  }
  const pending = form.formState.isSubmitting;
  return <form noValidate onSubmit={event => { void form.handleSubmit(submit)(event); }} className="space-y-6">
    <section className="rounded-2xl border bg-card p-5 sm:p-7">
      <h2 className="mb-6 text-xl font-semibold">Contact details</h2>
      <fieldset disabled={!hydrated || pending || uncertain} className="grid gap-5 sm:grid-cols-2">
        <FormField id="name" label={labels.name} required error={form.formState.errors.name?.message}>
          {attrs => <Input {...attrs} {...form.register("name")} autoComplete="name" />}
        </FormField>
        <FormField id="phone" label={labels.phone} error={form.formState.errors.phone?.message}>
          {attrs => <Input {...attrs} {...form.register("phone")} type="tel" autoComplete="tel" />}
        </FormField>
        <div className="sm:col-span-2">
          <FormField id="address" label={labels.address} error={form.formState.errors.address?.message}>
            {attrs => <Input {...attrs} {...form.register("address")} autoComplete="street-address" />}
          </FormField>
        </div>
      </fieldset>
    </section>
    {message && <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">{message}</p>}
    {saved && <p role="status" className="rounded-lg border p-4 text-sm">Profile saved.</p>}
    <div className="flex flex-wrap gap-3">
      <Button type="submit" disabled={!hydrated || pending || uncertain}>{pending ? "Saving profile..." : "Save profile"}</Button>
      {uncertain && <a href="/recipient/profile" className={buttonVariants({ variant: "outline" })}>Reload saved profile</a>}
    </div>
  </form>;
}
