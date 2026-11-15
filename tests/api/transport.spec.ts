import { test, expect } from "@playwright/test";
import { z } from "zod";
import { browserApi } from "../../lib/api/browser";
import { requestApi, assertApiPath } from "../../lib/api/transport";
import {
  ApiError,
  normalizeFieldErrors,
  parseRetryAfter,
  shouldRetryRead,
} from "../../lib/api/errors";
import { currentUserSchema, listSchema } from "../../lib/api/contracts";
import { apiBaseUrlSchema } from "../../lib/api/environment";

const originalFetch = globalThis.fetch;
test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("browser adapter stays same-origin and validates list envelopes", async () => {
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    expect(url).toBe("/api/blood-requests?page=2");
    expect(options).toMatchObject({
      cache: "no-store",
      credentials: "same-origin",
      redirect: "error",
    });
    expect(new Headers(options?.headers).has("Authorization")).toBe(false);
    return Response.json({
      success: true,
      message: "Found",
      data: {
        meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
        result: [{ id: "request-11", secret: "discard" }],
      },
    });
  };
  const result = await browserApi(
    "/blood-requests?page=2",
    listSchema(z.object({ id: z.string() })),
  );
  expect(result.data.result).toEqual([{ id: "request-11" }]);
  expect(result.data.meta.totalPages).toBe(2);
  expect(calls).toBe(1);
});

test("validation errors normalize only allowed form paths", async () => {
  globalThis.fetch = async () =>
    Response.json(
      {
        success: false,
        message: "Validation Error",
        errors: [
          { field: "body.email", message: "Invalid email" },
          { field: "body.email", message: "Duplicate error" },
          { field: "body.location.latitude", message: "Invalid latitude" },
          { field: "body.__proto__", message: "Unknown field" },
          { message: "Check your input" },
        ],
      },
      { status: 400 },
    );
  const error = await browserApi("/auth/register", z.unknown(), {
    method: "POST",
    body: {},
  }).catch((error: unknown) => error);
  expect(error).toBeInstanceOf(ApiError);
  const normalized = normalizeFieldErrors(
    error as ApiError,
    ["email", "location.latitude"] as const,
  );
  expect(normalized.fieldErrors).toEqual({
    email: "Invalid email",
    "location.latitude": "Invalid latitude",
  });
  expect(normalized.formErrors).toEqual(["Unknown field", "Check your input"]);
});

test("malformed success, HTML errors and private server diagnostics stay safe", async () => {
  globalThis.fetch = async () =>
    Response.json({ success: true, message: "OK", data: { id: 3 } });
  await expect(
    browserApi("/users/me", currentUserSchema),
  ).rejects.toMatchObject({ kind: "contract" });
  globalThis.fetch = async () =>
    new Response("<html>PRIVATE STACK</html>", { status: 502 });
  await expect(browserApi("/users/me", z.unknown())).rejects.toMatchObject({
    status: 502,
    message: "The service could not complete this request.",
  });
  globalThis.fetch = async () =>
    Response.json(
      {
        success: false,
        message: "DATABASE SECRET",
        errors: [{ message: "STACK" }],
      },
      { status: 500 },
    );
  await expect(browserApi("/users/me", z.unknown())).rejects.toMatchObject({
    status: 500,
    issues: [],
    message: "The service could not complete this request.",
  });
});

test("retry policy is bounded and excludes auth, rate limits, mutations and contract failures", async () => {
  for (const status of [400, 401, 403, 404, 409, 422, 429, 500])
    expect(shouldRetryRead(0, new ApiError("failure", status))).toBe(false);
  expect(shouldRetryRead(0, new ApiError("failure", 503))).toBe(true);
  expect(shouldRetryRead(2, new ApiError("failure", 503))).toBe(false);
  expect(
    shouldRetryRead(0, new ApiError("failure", 503, "http", [], 5000)),
  ).toBe(false);
  expect(shouldRetryRead(0, new ApiError("bad payload", 200, "contract"))).toBe(
    false,
  );
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new TypeError("network");
  };
  await expect(
    browserApi("/requests", z.unknown(), { method: "POST" }),
  ).rejects.toMatchObject({ kind: "network" });
  expect(calls).toBe(1);
  globalThis.fetch = async () =>
    Response.json(
      { success: false, message: "Slow down" },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  await expect(browserApi("/users/me", z.unknown())).rejects.toMatchObject({
    status: 429,
    retryAfterMs: 60_000,
  });
  expect(parseRetryAfter("invalid")).toBeUndefined();
  expect(parseRetryAfter("Thu, 01 Jan 1970 00:01:00 GMT", 0)).toBe(60_000);
});

test("cancellation propagates and server bearer headers are explicit", async () => {
  const controller = new AbortController();
  controller.abort(new DOMException("Cancelled", "AbortError"));
  globalThis.fetch = async (_url, options) => {
    options?.signal?.throwIfAborted();
    throw new Error("unexpected");
  };
  await expect(
    requestApi("http://localhost/api", z.unknown(), {
      signal: controller.signal,
    }),
  ).rejects.toMatchObject({ name: "AbortError" });
  globalThis.fetch = async (_url, options) => {
    expect(new Headers(options?.headers).get("Authorization")).toBe(
      "Bearer test-token",
    );
    return Response.json({ success: true, message: "OK", data: null });
  };
  await requestApi("http://localhost/api", z.null(), {}, "test-token");
});

test("environment and paths reject credential-bearing URLs and traversal", () => {
  expect(apiBaseUrlSchema.parse("http://localhost:13034/api/v1/")).toBe(
    "http://localhost:13034/api/v1",
  );
  for (const url of [
    "",
    "ftp://example.com",
    "https://secret@example.com",
    "https://example.com?key=secret",
    "https://example.com#fragment",
  ])
    expect(apiBaseUrlSchema.safeParse(url).success).toBe(false);
  for (const path of [
    "https://evil.test",
    "//evil.test",
    "/../users",
    "/%2e%2e/users",
    "/users\\me",
  ])
    expect(() => assertApiPath(path)).toThrow();
});
