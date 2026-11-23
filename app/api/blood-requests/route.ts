import { NextRequest, NextResponse } from "next/server";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { createRequestSchema, createdRequestSchema } from "@/features/requests/create-contract";

export async function POST(request: NextRequest) {
  try {
    requireOrigin(request);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (user.role !== "RECIPIENT" || user.status !== "ACTIVE") throw new ApiError("Recipient access required", 403);
    const payload = await body(request, createRequestSchema);
    const result = await serverApi("/blood-requests", createdRequestSchema, { method: "POST", body: payload, accessToken });
    return NextResponse.json({ success: true, message: "Blood request created", data: result.data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
