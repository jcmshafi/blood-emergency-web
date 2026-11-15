import { z } from "zod";
import { assertApiPath, requestApi, type ApiOptions } from "./transport";

// Same-origin handlers will be introduced in Phase 2B; no backend URL or tokens.
export function browserApi<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: ApiOptions,
) {
  assertApiPath(path);
  return requestApi(`/api${path}`, schema, options);
}
