"use client";
import { useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { matchingFilterSchema } from "./matching-contract";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
const subscribe = () => () => {};
export function MatchingFilter({ id, value }: { id: string; value: string }) {
  "use no memo";
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm({ resolver: zodResolver(matchingFilterSchema), defaultValues: { maxDistanceKm: value } });
  function navigate(distance: string) {
    startTransition(() => router.push(`/recipient/requests/${id}${distance ? `?maxDistanceKm=${encodeURIComponent(String(Number(distance)))}` : ""}`, { scroll: false }));
  }
  return <form noValidate onSubmit={event => { void form.handleSubmit(values => navigate(values.maxDistanceKm))(event); }} className="mt-5">
    <fieldset disabled={!ready || pending} className="flex flex-wrap items-end gap-3">
      <FormField id="maxDistanceKm" label="Maximum distance (km)" hint="Leave blank for all distances" error={form.formState.errors.maxDistanceKm?.message}>
        {attrs => <Input {...attrs} {...form.register("maxDistanceKm")} type="number" step="any" className="sm:w-64" />}
      </FormField>
      <Button type="submit">{pending ? "Finding donors..." : "Find donors"}</Button>
      <Button variant="outline" onClick={() => { form.reset({ maxDistanceKm: "" }); navigate(""); }}>Clear distance</Button>
    </fieldset>
    {pending && <p role="status" className="mt-3 text-sm">Updating donor matches...</p>}
  </form>;
}
export function RetryMatching() {
  return <Button variant="outline" onClick={() => window.location.reload()}>Retry donor matching</Button>;
}
