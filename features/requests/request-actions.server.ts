import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { ownedRequestSchema } from "./owned-contracts";
import { createdRequestSchema } from "./create-contract";

export async function requestAction(request: NextRequest, params: Promise<{ id: string }>, action: "cancel" | "delete") {
  try {
    requireOrigin(request);
    const parsed = z.string().uuid().safeParse((await params).id);
    if (!parsed.success) throw new ApiError("Invalid request ID", 400);
    const id = parsed.data;
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (user.role !== "RECIPIENT" || user.status !== "ACTIVE") throw new ApiError("Recipient access required", 403);
    await body(request, z.object({ confirm: z.literal(action) }).strict());
    // Read current ownership/status; the upstream mutation rechecks ownership.
    const current = (await serverApi(`/blood-requests/${id}/workspace`, ownedRequestSchema, { accessToken })).data;
    if (action === "cancel") {
      if (current.status === "CANCELLED") throw new ApiError("This request is already cancelled. Refresh its details.", 409);
      await serverApi(`/blood-requests/${id}`, createdRequestSchema, { method: "PATCH", body: { status: "CANCELLED" }, accessToken });
    } else {
      await serverApi(`/blood-requests/${id}`, z.null(), { method: "DELETE", accessToken });
    }
    for (const path of ["/recipient", "/recipient/requests", `/recipient/requests/${id}`, `/recipient/requests/${id}/edit`, "/requests", `/requests/${id}`, "/"]) revalidatePath(path);
    return NextResponse.json({ success: true, message: action === "cancel" ? "Request cancelled" : "Request deleted", data: { id } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
