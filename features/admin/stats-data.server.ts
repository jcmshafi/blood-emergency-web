import "server-only";
import { cookies } from "next/headers";
import { serverApi } from "@/lib/api/api.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { ApiError } from "@/lib/api/errors";
import { dashboardStatsSchema, type DashboardStats } from "./stats-contract";

export type StatsResult =
  | { state: "ok"; data: DashboardStats }
  | { state: "refresh" }
  | { state: "forbidden" };

/** Administrator-only read; the backend re-checks the role on every call. */
export async function readDashboardStats(): Promise<StatsResult> {
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  try {
    const response = await serverApi("/admin/dashboard-stats", dashboardStatsSchema, { accessToken });
    return { state: "ok", data: response.data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { state: "refresh" };
    if (error instanceof ApiError && error.status === 403) return { state: "forbidden" };
    throw error;
  }
}
