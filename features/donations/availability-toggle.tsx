"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { queryKeys, type QueryIdentity } from "@/lib/query/keys";
import { donorProfileSchema, type DonorProfile } from "./profile-contract";

type Identity = NonNullable<QueryIdentity>;
type Context = { previous: DonorProfile };

/**
 * Optimistic availability switch. The cached profile is updated immediately, the
 * previous value is snapshotted, and any failure restores it. The key is scoped
 * to the signed-in identity, so another account never sees this cache.
 */
export function AvailabilityToggle({ identity, initial }: { identity: Identity; initial: DonorProfile }) {
  const router = useRouter();
  const client = useQueryClient();
  const key = queryKeys.private(identity, "donor-profile");
  const [message, setMessage] = useState("");
  const { data: profile = initial } = useQuery({
    queryKey: key,
    queryFn: () => Promise.resolve(initial), // never refetched; the server page owns reads
    initialData: initial,
    staleTime: Infinity,
    enabled: false,
  });

  const mutation = useMutation<DonorProfile, unknown, boolean, Context>({
    mutationFn: (isAvailable) =>
      browserApi("/donor/profile", donorProfileSchema, { method: "PATCH", body: { isAvailable } }).then((r) => r.data),
    onMutate: async (isAvailable) => {
      setMessage("");
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<DonorProfile>(key) ?? initial;
      client.setQueryData<DonorProfile>(key, { ...previous, isAvailable });
      return { previous };
    },
    onError: (error, _value, context) => {
      if (context) client.setQueryData(key, context.previous);
      setMessage(
        error instanceof ApiError && error.status >= 400 && error.status < 500
          ? error.message
          : "We could not confirm that change, so your previous availability is shown. Reload to check your saved status.",
      );
    },
    onSuccess: (saved) => {
      client.setQueryData(key, saved);
      // Refresh server-rendered eligibility/overview data.
      router.refresh();
    },
  });

  const available = profile.isAvailable;
  return (
    <section aria-labelledby="availability-heading" className="rounded-2xl border bg-card p-5 sm:p-7">
      <h2 id="availability-heading" className="text-xl font-semibold">Availability</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Turn this off when you cannot donate. Unavailable donors are not offered new matching requests.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          role="switch"
          aria-checked={available}
          aria-labelledby="availability-label"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(!available)}
          className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 aria-checked:bg-primary motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className={`inline-block size-6 rounded-full bg-background shadow transition-transform motion-reduce:transition-none ${available ? "translate-x-6" : "translate-x-0.5"}`}
          />
        </button>
        <span id="availability-label" className="font-medium">
          {available ? "Available to donate" : "Not available"}
        </span>
        {mutation.isPending && (
          <span role="status" className="text-sm text-muted-foreground">
            Saving...
          </span>
        )}
      </div>
      {message && (
        <p role="alert" className="mt-4 rounded-lg border border-destructive p-4 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
