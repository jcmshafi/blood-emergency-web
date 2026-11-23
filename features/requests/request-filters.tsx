"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useTransition,
  useSyncExternalStore,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { bloodGroupLabels } from "./contracts";
import {
  parseRequestFilters,
  parseRequestControls,
  requestListParams,
  requestControlsSchema,
  type RequestControls,
} from "./filters";

const selectClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base";
const subscribeToHydration = () => () => {};

export function RequestFiltersForm({ basePath = "/requests" }: { basePath?: "/requests" | "/recipient/requests" }) {
  "use no memo"; // RHF registration must rerun after URL-driven reset.
  const ready = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const router = useRouter();
  const searchParams = useSearchParams();
  const url = searchParams.toString();
  // Page navigation must not reset an in-progress filter edit.
  const controlParams = new URLSearchParams(url);
  controlParams.delete("page");
  const controlUrl = controlParams.toString();
  const filters = useMemo(() => {
    const query = new URLSearchParams(controlUrl);
    return parseRequestControls(
      Object.fromEntries(
        Array.from(new Set(query.keys()), (key) => [
          key,
          query.getAll(key).length === 1 ? query.get(key)! : query.getAll(key),
        ]),
      ),
    );
  }, [controlUrl]);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RequestControls>({
    resolver: zodResolver(requestControlsSchema),
    defaultValues: filters,
  });

  useEffect(() => {
    clearTimeout(timer.current);
    reset(filters);
  }, [filters, reset]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(values: RequestControls) {
    clearTimeout(timer.current);
    const query = requestListParams(values).toString();
    // Start at the first page after any filter change; ignore unrecognized URL keys.
    if (query === url) return;
    startTransition(() =>
      router.push(query ? `${basePath}?${query}` : basePath, {
        scroll: false,
      }),
    );
  }
  function schedule(delay: number) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void handleSubmit(apply)();
    }, delay);
  }

  return (
    <form
      aria-label="Filter blood requests"
      aria-busy={pending}
      onSubmit={(event) => {
        void handleSubmit(apply)(event);
      }}
      className="mt-7 rounded-2xl border bg-card p-5"
    >
      <fieldset
        disabled={!ready || pending}
        className="grid items-start gap-4 disabled:opacity-60 md:grid-cols-2 xl:grid-cols-4"
      >
        <legend className="sr-only">Find blood requests</legend>
        <FormField
          id="request-search"
          label="Search requests"
          error={errors.searchTerm?.message}
        >
          {(attributes) => (
            <>
              <Input
                {...attributes}
                aria-describedby={[
                  attributes["aria-describedby"],
                  "request-search-hint",
                ]
                  .filter(Boolean)
                  .join(" ")}
                className="h-11"
                type="search"
                {...register("searchTerm", { onChange: () => schedule(400) })}
                placeholder="Search by name or location"
              />
              <p
                id="request-search-hint"
                className="text-xs text-muted-foreground"
              >
                Patient, hospital or address
              </p>
            </>
          )}
        </FormField>
        <FormField
          id="request-blood-group"
          label="Blood group"
          error={errors.bloodGroup?.message}
        >
          {(attributes) => (
            <select
              {...attributes}
              {...register("bloodGroup", { onChange: () => schedule(0) })}
              className={selectClass}
            >
              <option value="">All blood groups</option>
              {Object.entries(bloodGroupLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField
          id="request-urgency"
          label="Urgency"
          error={errors.urgency?.message}
        >
          {(attributes) => (
            <select
              {...attributes}
              {...register("urgency", { onChange: () => schedule(0) })}
              className={selectClass}
            >
              <option value="">All priorities</option>
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
              <option value="CRITICAL">Critical</option>
            </select>
          )}
        </FormField>
        <FormField
          id="request-status"
          label="Status"
          error={errors.status?.message}
        >
          {(attributes) => (
            <select
              {...attributes}
              {...register("status", { onChange: () => schedule(0) })}
              className={selectClass}
            >
              <option value="">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="MATCHED">Matched</option>
              <option value="FULFILLED">Fulfilled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          )}
        </FormField>
        <div className="grid items-start gap-4 border-t pt-4 md:col-span-2 md:grid-cols-3 xl:col-span-4">
          <FormField id="request-sort" label="Sort by">
            {(attributes) => (
              <select
                {...attributes}
                {...register("sortBy", { onChange: () => schedule(0) })}
                className={selectClass}
              >
                <option value="createdAt">Date posted</option>
                <option value="updatedAt">Last updated</option>
                <option value="urgency">Urgency</option>
                <option value="unitsNeeded">Units requested</option>
              </select>
            )}
          </FormField>
          <FormField id="request-order" label="Sort order">
            {(attributes) => (
              <select
                {...attributes}
                {...register("sortOrder", { onChange: () => schedule(0) })}
                className={selectClass}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            )}
          </FormField>
          <FormField id="request-limit" label="Requests per page">
            {(attributes) => (
              <select
                {...attributes}
                {...register("limit", { onChange: () => schedule(0) })}
                className={selectClass}
              >
                {[5, 10, 20, 50].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        </div>
        <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
          <Button type="submit">
            {pending ? "Updating requests..." : "Apply filters"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const cleared = { ...filters, ...parseRequestFilters({}) };
              reset(cleared);
              apply(cleared);
            }}
          >
            Clear filters
          </Button>
          <p className="text-xs text-muted-foreground">
            Search updates after typing pauses. Filters are saved in the URL.
          </p>
        </div>
      </fieldset>
      {pending && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Updating results...
        </p>
      )}
    </form>
  );
}
