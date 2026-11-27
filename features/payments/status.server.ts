import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { paymentDetailSchema, paymentStateSchema, type PaymentStatus } from "./records";

type Params = Promise<{ id: string }>;

async function context(request: NextRequest, params: Params) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) throw new ApiError("Invalid payment ID", 400);
  const accessToken = request.cookies.get(cookieNames.access)?.value;
  if (!accessToken) throw new ApiError("Please sign in", 401);
  return { id: id.data, accessToken };
}
const state = (status: PaymentStatus) =>
  NextResponse.json({ success: true, message: "Payment status", data: { status } }, { headers: { "Cache-Control": "no-store" } });

/** GET: the backend authorizes (payer or admin) and may reconcile a pending payment with Stripe. */
export async function paymentStatus(request: NextRequest, params: Params) {
  try {
    const { id, accessToken } = await context(request, params);
    const payment = (await serverApi(`/payments/${id}`, paymentDetailSchema, { accessToken })).data;
    return state(payment.status);
  } catch (error) {
    return failure(error);
  }
}

/** POST: leave an unpaid checkout. The backend asks Stripe first and never cancels a paid session. */
export async function cancelPayment(request: NextRequest, params: Params) {
  try {
    requireOrigin(request);
    const { id, accessToken } = await context(request, params);
    const result = (
      await serverApi(`/payments/${id}/cancel`, z.object({ payment: paymentStateSchema }), { method: "POST", accessToken })
    ).data;
    return state(result.payment.status);
  } catch (error) {
    return failure(error);
  }
}
