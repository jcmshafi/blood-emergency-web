import "server-only";
import { cookies } from "next/headers";
import type { z } from "zod";
import { serverApi } from "@/lib/api/api.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { ApiError } from "@/lib/api/errors";
import { adminUsersDataSchema } from "./users-contract";
import { auditLogsDataSchema } from "./audit-contract";

export type ListResult<T> = { state: "ok"; data: T } | { state: "refresh" } | { state: "forbidden" };

/** Administrator-only reads; the backend re-checks the role and the allow-listed query on every call. */
async function readAdminList<S extends z.ZodType>(path: string, schema: S, query: URLSearchParams): Promise<ListResult<z.infer<S>>> {
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  try {
    const response = await serverApi(`${path}?${query}`, schema, { accessToken });
    return { state: "ok", data: response.data as z.infer<S> };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { state: "refresh" };
    if (error instanceof ApiError && error.status === 403) return { state: "forbidden" };
    throw error;
  }
}

export const readAdminUsers = (query: URLSearchParams) => readAdminList("/admin/users", adminUsersDataSchema, query);
export const readAuditLogs = (query: URLSearchParams) => readAdminList("/admin/audit-logs", auditLogsDataSchema, query);
