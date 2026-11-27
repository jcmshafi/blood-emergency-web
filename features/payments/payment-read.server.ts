import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { paymentDetailSchema, type PaymentDetail } from "./records";

export type PaymentRead =
  | { state: "ready"; payment: PaymentDetail }
  | { state: "refresh" }
  | { state: "unavailable" };

/** Missing and forbidden look the same, so another payer's records are never confirmed to exist. */
export async function readPayment(value: unknown): Promise<PaymentRead> {
  const id = z.string().uuid().safeParse(value);
  if (!id.success) return { state: "unavailable" };
  const accessToken = (await cookies()).get(cookieNames.access)?.value;
  try {
    return { state: "ready", payment: (await serverApi(`/payments/${id.data}`, paymentDetailSchema, { accessToken })).data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { state: "refresh" };
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return { state: "unavailable" };
    throw error;
  }
}
