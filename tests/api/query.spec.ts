import { test, expect } from "@playwright/test";
import { hydrate } from "@tanstack/react-query";
import {
  createQueryClient,
  clearSessionCache,
  dehydrateForIdentity,
} from "../../lib/query/client";
import { queryKeys } from "../../lib/query/keys";
import { ApiError } from "../../lib/api/errors";

const donor = { id: "demo-donor", role: "DONOR" } as const;
const admin = { id: "demo-admin", role: "ADMIN" } as const;
test("request caches are independent and hydration only includes the current identity", () => {
  const a = createQueryClient(),
    b = createQueryClient();
  a.setQueryData(queryKeys.private(donor, "profile"), {
    name: "Donor private",
  });
  a.setQueryData(queryKeys.private(admin, "profile"), {
    name: "Admin private",
  });
  a.setQueryData(queryKeys.public("requests"), []);
  const snapshot = dehydrateForIdentity(a, donor);
  hydrate(b, snapshot.state);
  expect(b.getQueryData(queryKeys.private(donor, "profile"))).toEqual({
    name: "Donor private",
  });
  expect(b.getQueryData(queryKeys.private(admin, "profile"))).toBeUndefined();
  expect(dehydrateForIdentity(a, null).state.queries).toHaveLength(1);
  a.clear();
  b.clear();
});

test("account clearing cancels in-flight reads, removes mutations and prevents late cache restoration", async () => {
  const client = createQueryClient();
  client.setQueryData(queryKeys.private(donor, "profile"), { private: true });
  let resolve!: (value: string) => void;
  const pending = client
    .fetchQuery({
      queryKey: queryKeys.private(donor, "history"),
      queryFn: () =>
        new Promise<string>((done) => {
          resolve = done;
        }),
    })
    .catch(() => undefined);
  client
    .getMutationCache()
    .build(client, {
      mutationKey: ["private", donor.id],
      mutationFn: async () => "private mutation",
    });
  await clearSessionCache(client);
  resolve("late donor data");
  await pending;
  expect(client.getQueryCache().getAll()).toHaveLength(0);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
  expect(
    client.getQueryData(queryKeys.private(admin, "profile")),
  ).toBeUndefined();
});

test("query retries stop after three attempts and mutations never retry", async () => {
  const client = createQueryClient();
  let attempts = 0;
  await expect(
    client.fetchQuery({
      queryKey: queryKeys.public("test"),
      retryDelay: 0,
      queryFn: async () => {
        attempts++;
        throw new ApiError("Unavailable", 503);
      },
    }),
  ).rejects.toBeInstanceOf(ApiError);
  expect(attempts).toBe(3);
  let mutations = 0;
  const mutation = client.getMutationCache().build(client, {
    mutationFn: async () => {
      mutations++;
      throw new ApiError("Unavailable", 503);
    },
  });
  await expect(mutation.execute(undefined)).rejects.toBeInstanceOf(ApiError);
  expect(mutations).toBe(1);
  client.clear();
});
