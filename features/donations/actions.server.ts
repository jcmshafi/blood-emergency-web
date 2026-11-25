import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import {
  acceptBodySchema,
  acceptResultSchema,
  assignmentChangeBodySchema,
  assignmentResultSchema,
  donorDependentPaths,
} from "./action-contract";

const id = z.string().uuid();
type Params = Promise<{ id: string }>;

async function donorToken(request: NextRequest) {
  requireOrigin(request);
  const accessToken = request.cookies.get(cookieNames.access)?.value;
  if (!accessToken) throw new ApiError("Please sign in", 401);
  const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
  if (user.role !== "DONOR" || user.status !== "ACTIVE") throw new ApiError("Donor access required", 403);
  return accessToken;
}
const json = (message: string, data: unknown, status = 200) =>
  NextResponse.json({ success: true, message, data }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Same-origin POST -> backend POST /blood-requests/:id/accept. The backend
 * remains the authority for availability, cooldown, compatibility, capacity and
 * duplicates; its message is surfaced unchanged.
 */
export async function acceptRequest(request: NextRequest, params: Params) {
  try {
    const requestId = id.safeParse((await params).id);
    if (!requestId.success) throw new ApiError("Invalid request ID", 400);
    const accessToken = await donorToken(request);
    const payload = await body(request, acceptBodySchema);
    const result = await serverApi(`/blood-requests/${requestId.data}/accept`, acceptResultSchema, {
      accessToken,
      method: "POST",
      body: payload,
    });
    for (const path of donorDependentPaths(requestId.data)) revalidatePath(path);
    return json("Request accepted", result.data, 201);
  } catch (error) {
    return failure(error);
  }
}

/** Same-origin PATCH -> backend PATCH /donations/:id/status (donor-owned assignments only). */
export async function updateAssignment(request: NextRequest, params: Params) {
  try {
    const assignmentId = id.safeParse((await params).id);
    if (!assignmentId.success) throw new ApiError("Invalid assignment ID", 400);
    const accessToken = await donorToken(request);
    const payload = await body(request, assignmentChangeBodySchema);
    const result = await serverApi(`/donations/${assignmentId.data}/status`, assignmentResultSchema, {
      accessToken,
      method: "PATCH",
      body: payload,
    });
    for (const path of donorDependentPaths()) revalidatePath(path);
    return json("Assignment updated", result.data);
  } catch (error) {
    return failure(error);
  }
}
