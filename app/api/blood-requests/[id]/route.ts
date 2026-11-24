import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { createdRequestSchema } from "@/features/requests/create-contract";
import { editRequestPatchSchema } from "@/features/requests/edit-contract";
import { requestAction } from "@/features/requests/request-actions.server";

export function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return requestAction(request, params, "delete");
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireOrigin(request);
    const parsed = z.string().uuid().safeParse((await params).id);
    if (!parsed.success) throw new ApiError("Invalid request ID", 400);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (user.role !== "RECIPIENT" || user.status !== "ACTIVE") throw new ApiError("Recipient access required", 403);
    const payload = await body(request, editRequestPatchSchema);
    // The backend authorizes ownership on this mutation, including direct calls.
    const result = await serverApi(`/blood-requests/${parsed.data}`, createdRequestSchema, { method: "PATCH", body: payload, accessToken });
    for (const path of ["/recipient", "/recipient/requests", `/recipient/requests/${parsed.data}`, `/recipient/requests/${parsed.data}/edit`, "/requests", `/requests/${parsed.data}`, "/"]) revalidatePath(path);
    return NextResponse.json({ success: true, message: "Blood request updated", data: result.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
