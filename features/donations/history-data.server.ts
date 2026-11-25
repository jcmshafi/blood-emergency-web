import "server-only";
import { cookies } from "next/headers";
import { serverApi } from "@/lib/api/api.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { ApiError } from "@/lib/api/errors";
import { donorHistoryDataSchema, type DonorHistory } from "./contracts";

export type HistoryResult =
  | { state: "ok"; data: DonorHistory }
  | { state: "refresh" }
  | { state: "forbidden" };

/** Reads the authenticated donor's history; the donor ID never leaves the session. */
export async function readDonorHistory(query: URLSearchParams): Promise<HistoryResult> {
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  try {
    const response = await serverApi(`/donations/my-history?${query}`, donorHistoryDataSchema, { accessToken });
    return { state: "ok", data: response.data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { state: "refresh" };
    if (error instanceof ApiError && error.status === 403) return { state: "forbidden" };
    throw error;
  }
}
