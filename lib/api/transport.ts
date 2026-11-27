import { z } from "zod";
import { failureSchema, successSchema } from "./contracts";
import { ApiError, parseRetryAfter } from "./errors";

export type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Extra request headers set by trusted adapters only (for example Idempotency-Key). */
  headers?: Record<string, string>;
};

export function assertApiPath(path: string) {
  // Paths are authored by adapters, never an arbitrary forwarding URL.
  if (!/^\/[a-zA-Z0-9/_-]+(?:\?[^#\\]*)?$/.test(path) || path.includes("//")) {
    throw new Error(
      "API path must be an absolute local path without traversal",
    );
  }
}

export async function requestApi<T>(
  url: string,
  schema: z.ZodType<T>,
  options: ApiOptions = {},
  authorization?: string,
) {
  const timeout = AbortSignal.timeout(15_000);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout;
  const headers = new Headers({ Accept: "application/json" });
  if (authorization) headers.set("Authorization", `Bearer ${authorization}`);
  if (options.body !== undefined)
    headers.set("Content-Type", "application/json");
  for (const [name, value] of Object.entries(options.headers ?? {}))
    headers.set(name, value);
  let response: Response;
  let payload: unknown;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      signal,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      credentials: "same-origin",
      redirect: "error",
    });
    const text = await response.text();
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  } catch {
    if (options.signal?.aborted) throw options.signal.reason;
    if (timeout.aborted)
      throw new ApiError(
        "The request timed out. Please try again.",
        0,
        "timeout",
      );
    throw new ApiError(
      "Unable to reach the service. Please try again.",
      0,
      "network",
    );
  }
  const failure = failureSchema.safeParse(payload);
  if (!response.ok || failure.success) {
    const safeFailure =
      failure.success && response.status < 500 ? failure.data : undefined;
    throw new ApiError(
      safeFailure?.message ?? "The service could not complete this request.",
      response.status,
      "http",
      safeFailure?.errors ?? [],
      parseRetryAfter(response.headers.get("Retry-After")),
    );
  }
  const parsed = successSchema(schema).safeParse(payload);
  if (!parsed.success)
    throw new ApiError(
      "The service returned an unexpected response.",
      response.status,
      "contract",
    );
  return parsed.data;
}
