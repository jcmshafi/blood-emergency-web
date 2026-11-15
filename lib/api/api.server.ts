import "server-only";
import { z } from "zod";
import { apiBaseUrlSchema } from "./environment";
import { assertApiPath, requestApi, type ApiOptions } from "./transport";

export function serverApi<T>(
  path: string,
  schema: z.ZodType<T>,
  options: ApiOptions & { accessToken?: string } = {},
) {
  assertApiPath(path);
  const result = apiBaseUrlSchema.safeParse(process.env.API_BASE_URL);
  if (!result.success)
    throw new Error(
      "Set a valid server-only API_BASE_URL before using the API adapter.",
    );
  const { accessToken, ...requestOptions } = options;
  return requestApi(
    `${result.data}${path}`,
    schema,
    requestOptions,
    accessToken,
  );
}
