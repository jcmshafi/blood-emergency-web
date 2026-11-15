import { z } from "zod";
import { assertApiPath, requestApi, type ApiOptions } from "./transport";
import { ApiError } from "./errors";
import {
  currentRefreshVersion,
  endSession,
  refreshSession,
  waitForRefresh,
  isSessionEnding,
} from "@/lib/auth/session-client";

// Explicit same-origin handlers; no backend URL or tokens in browser code.
export async function browserApi<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: ApiOptions,
) {
  assertApiPath(path);
  const authAction = path.startsWith("/auth/");
  if (authAction) await waitForRefresh();
  if (!authAction && isSessionEnding())
    throw new ApiError("Your session has ended", 401);
  const version = currentRefreshVersion();
  try {
    return await requestApi(`/api${path}`, schema, options);
  } catch (error) {
    if (
      authAction ||
      !(error instanceof ApiError) ||
      error.status !== 401 ||
      typeof window === "undefined"
    )
      throw error;
    options?.signal?.throwIfAborted();
    try {
      if (version === currentRefreshVersion()) await refreshSession();
    } catch {
      await endSession();
      throw new ApiError("Your session has expired. Please log in again.", 401);
    }
    options?.signal?.throwIfAborted();
    if (isSessionEnding()) throw new ApiError("Your session has ended", 401);
    try {
      return await requestApi(`/api${path}`, schema, options);
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401)
        await endSession();
      throw retryError;
    }
  }
}
