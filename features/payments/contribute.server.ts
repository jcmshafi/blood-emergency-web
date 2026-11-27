import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { ownedRequestSchema } from "@/features/requests/owned-contracts";
import { backendCheckoutSchema, contributeBodySchema } from "./contract";

export type ContributeScope = "recipient" | "admin";
const scopes = {
  recipient: { role: "RECIPIENT", denied: "Recipient access required", paths: (id: string) => [`/recipient/requests/${id}`, "/recipient/payments"] },
  admin: { role: "ADMIN", denied: "Administrator access required", paths: (id: string) => [`/admin/requests/${id}`] },
} as const;

/**
 * Defence in depth: the backend already validates the URL; the browser only ever follows Stripe's
 * hosted checkout. CHECKOUT_TEST_ORIGIN exists for the fixture gateway in automated tests and must
 * stay unset everywhere else.
 */
function trustedCheckoutUrl(value: string) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.username || url.password) return false;
  if (url.protocol === "https:" && url.host === "checkout.stripe.com") return true;
  const testOrigin = process.env.CHECKOUT_TEST_ORIGIN;
  return Boolean(testOrigin) && url.origin === testOrigin;
}

/**
 * Same-origin POST -> backend POST /payments/stripe/checkout. The payer comes from the session, the
 * request must be one the caller may manage (owner, or administrator), and the amount is parsed by
 * the backend again. The attempt key travels as the Idempotency-Key header.
 */
export async function contribute(request: NextRequest, params: Promise<{ id: string }>, scope: ContributeScope) {
  try {
    const id = z.string().uuid().safeParse((await params).id);
    if (!id.success) throw new ApiError("Invalid request ID", 400);
    requireOrigin(request);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (user.role !== scopes[scope].role || user.status !== "ACTIVE") throw new ApiError(scopes[scope].denied, 403);
    const payload = await body(request, contributeBodySchema);

    const current = (await serverApi(`/blood-requests/${id.data}/workspace`, ownedRequestSchema, { accessToken })).data;
    if (current.status === "CANCELLED") throw new ApiError("This request is cancelled, so it cannot receive contributions.", 409);

    const created = (
      await serverApi("/payments/stripe/checkout", backendCheckoutSchema, {
        method: "POST",
        accessToken,
        headers: { "Idempotency-Key": payload.idempotencyKey },
        body: { requestId: id.data, amount: payload.amount },
      })
    ).data;
    if (created.checkoutUrl && !trustedCheckoutUrl(created.checkoutUrl)) {
      throw new ApiError("The payment gateway returned an unexpected address.", 502);
    }
    for (const path of scopes[scope].paths(id.data)) revalidatePath(path);
    return NextResponse.json(
      {
        success: true,
        message: "Checkout ready",
        data: {
          paymentId: created.payment.id,
          status: created.payment.status,
          checkoutUrl: created.payment.status === "PENDING" ? created.checkoutUrl : null,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    // No usable answer (timeout, network, unreadable reply) is not a confirmed failed start:
    // report 504 so the browser keeps the same attempt key.
    if (error instanceof ApiError && error.kind !== "http") {
      return failure(new ApiError("Checkout could not be confirmed.", 504));
    }
    return failure(error);
  }
}
