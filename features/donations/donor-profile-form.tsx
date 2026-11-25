"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { browserApi } from "@/lib/api/browser";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { bloodGroupLabels } from "@/features/requests/contracts";
import {
  donorProfileFields,
  donorProfileFormSchema,
  donorProfileSchema,
  toPatch,
  type DonorProfileFormValues,
} from "./profile-contract";

const subscribe = () => () => {};
const selectClass = "h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base";

export function DonorProfileForm({ initialValues }: { initialValues: DonorProfileFormValues }) {
  "use no memo";
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const lock = useRef(false);
  const baseline = useRef(initialValues);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const form = useForm<DonorProfileFormValues>({
    resolver: zodResolver(donorProfileFormSchema),
    defaultValues: initialValues,
  });

  async function submit(values: DonorProfileFormValues) {
    if (lock.current) return;
    setSaved(false);
    const patch = toPatch(values, baseline.current);
    if (!Object.keys(patch).length) {
      setMessage("No changes to save.");
      return;
    }
    lock.current = true;
    setMessage("");
    try {
      await browserApi("/donor/profile", donorProfileSchema, { method: "PATCH", body: patch });
      baseline.current = values;
      form.reset(values);
      setSaved(true);
      router.refresh();
      lock.current = false;
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        const mapped = normalizeFieldErrors(error, donorProfileFields);
        const invalid = donorProfileFields.filter((field) => mapped.fieldErrors[field]);
        for (const field of invalid) form.setError(field, { message: mapped.fieldErrors[field] });
        if (invalid[0]) form.setFocus(invalid[0]);
        setMessage(mapped.formErrors[0] ?? error.message);
        lock.current = false;
      } else {
        setUncertain(true);
        setMessage(
          "We could not confirm whether your changes were saved. Reload to check your saved profile before editing again.",
        );
      }
    }
  }

  const pending = form.formState.isSubmitting;
  const errors = form.formState.errors;
  return (
    <form
      noValidate
      aria-label="Donor profile"
      onSubmit={(event) => {
        void form.handleSubmit(submit)(event);
      }}
      className="space-y-6"
    >
      <section className="rounded-2xl border bg-card p-5 sm:p-7">
        <h2 className="mb-6 text-xl font-semibold">Donor details</h2>
        <fieldset disabled={!hydrated || pending || uncertain} className="grid gap-5 sm:grid-cols-2">
          <FormField id="bloodGroup" label="Blood group" error={errors.bloodGroup?.message}>
            {(attrs) => (
              <select {...attrs} {...form.register("bloodGroup")} className={selectClass}>
                <option value="">Not set</option>
                {Object.entries(bloodGroupLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField id="phone" label="Phone number" error={errors.phone?.message}>
            {(attrs) => <Input {...attrs} {...form.register("phone")} type="tel" autoComplete="tel" />}
          </FormField>
          <div className="sm:col-span-2">
            <FormField id="address" label="Address" error={errors.address?.message}>
              {(attrs) => <Input {...attrs} {...form.register("address")} autoComplete="street-address" />}
            </FormField>
          </div>
          <FormField id="latitude" label="Latitude" hint="Used to find requests near you. -90 to 90." error={errors.latitude?.message}>
            {(attrs) => <Input {...attrs} {...form.register("latitude")} inputMode="decimal" />}
          </FormField>
          <FormField id="longitude" label="Longitude" hint="-180 to 180." error={errors.longitude?.message}>
            {(attrs) => <Input {...attrs} {...form.register("longitude")} inputMode="decimal" />}
          </FormField>
        </fieldset>
      </section>
      {message && (
        <p role="alert" className="rounded-lg border border-destructive p-4 text-sm">
          {message}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-lg border p-4 text-sm">
          Profile saved.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={!hydrated || pending || uncertain}>
          {pending ? "Saving profile..." : "Save profile"}
        </Button>
        {uncertain && (
          <a href="/donor/profile" className={buttonVariants({ variant: "outline" })}>
            Reload saved profile
          </a>
        )}
      </div>
    </form>
  );
}
