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
import { createRequestSchema, createdRequestSchema } from "./create-contract";
import { editRequestPatchSchema } from "./edit-contract";

/**
 * Request mutations run in two workspaces. The scope picks the one role allowed to use the handler,
 * so the recipient routes stay recipient-only and the admin routes stay admin-only; the backend
 * still authorizes every call (owner or admin) independently.
 */
export type RequestScope = "recipient" | "admin";
const scopes = {
  recipient: {
    role: "RECIPIENT",
    denied: "Recipient access required",
    paths: (id?: string) => [
      "/recipient",
      "/recipient/requests",
      ...(id ? [`/recipient/requests/${id}`, `/recipient/requests/${id}/edit`, `/requests/${id}`] : []),
      "/requests",
      "/",
    ],
  },
  admin: {
    role: "ADMIN",
    denied: "Administrator access required",
    paths: (id?: string) => [
      "/admin",
      "/admin/requests",
      ...(id ? [`/admin/requests/${id}`, `/admin/requests/${id}/edit`, `/requests/${id}`] : []),
      "/requests",
      "/",
    ],
  },
} as const;

async function authorize(request: NextRequest, scope: RequestScope) {
  requireOrigin(request);
  const accessToken = request.cookies.get(cookieNames.access)?.value;
  if (!accessToken) throw new ApiError("Please sign in", 401);
  const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
  if (user.role !== scopes[scope].role || user.status !== "ACTIVE") throw new ApiError(scopes[scope].denied, 403);
  return accessToken;
}
async function requestId(params: Promise<{ id: string }>) {
  const parsed = z.string().uuid().safeParse((await params).id);
  if (!parsed.success) throw new ApiError("Invalid request ID", 400);
  return parsed.data;
}
const json = (message: string, data: unknown, status = 200) =>
  NextResponse.json({ success: true, message, data }, { status, headers: { "Cache-Control": "no-store" } });

export async function createRequest(request: NextRequest, scope: RequestScope) {
  try {
    const accessToken = await authorize(request, scope);
    const payload = await body(request, createRequestSchema);
    const result = await serverApi("/blood-requests", createdRequestSchema, { method: "POST", body: payload, accessToken });
    for (const path of scopes[scope].paths()) revalidatePath(path);
    return json("Blood request created", result.data, 201);
  } catch (error) {
    return failure(error);
  }
}

export async function editRequest(request: NextRequest, params: Promise<{ id: string }>, scope: RequestScope) {
  try {
    const id = await requestId(params);
    const accessToken = await authorize(request, scope);
    const payload = await body(request, editRequestPatchSchema);
    // The backend authorizes ownership (or admin) on this mutation, including direct calls.
    const result = await serverApi(`/blood-requests/${id}`, createdRequestSchema, { method: "PATCH", body: payload, accessToken });
    for (const path of scopes[scope].paths(id)) revalidatePath(path);
    return json("Blood request updated", result.data);
  } catch (error) {
    return failure(error);
  }
}

export async function requestAction(
  request: NextRequest,
  params: Promise<{ id: string }>,
  action: "cancel" | "delete",
  scope: RequestScope = "recipient",
) {
  try {
    const id = await requestId(params);
    const accessToken = await authorize(request, scope);
    await body(request, z.object({ confirm: z.literal(action) }).strict());
    // Read current ownership/status; the upstream mutation rechecks ownership.
    const current = (await serverApi(`/blood-requests/${id}/workspace`, ownedRequestSchema, { accessToken })).data;
    if (action === "cancel") {
      if (current.status === "CANCELLED") throw new ApiError("This request is already cancelled. Refresh its details.", 409);
      await serverApi(`/blood-requests/${id}`, createdRequestSchema, { method: "PATCH", body: { status: "CANCELLED" }, accessToken });
    } else {
      await serverApi(`/blood-requests/${id}`, z.null(), { method: "DELETE", accessToken });
    }
    for (const path of scopes[scope].paths(id)) revalidatePath(path);
    return json(action === "cancel" ? "Request cancelled" : "Request deleted", { id });
  } catch (error) {
    return failure(error);
  }
}
