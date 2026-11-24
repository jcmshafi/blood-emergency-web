import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { ownedRequestSchema } from "@/features/requests/owned-contracts";
import { assignmentResultSchema, assignmentUpdateSchema } from "@/features/requests/assignment-contract";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; assignmentId: string }> }) {
  try {
    requireOrigin(request);
    const parsed = z.object({ id: z.string().uuid(), assignmentId: z.string().uuid() }).safeParse(await params);
    if (!parsed.success) throw new ApiError("Invalid request or assignment ID", 400);
    const { id, assignmentId } = parsed.data;
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const user = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (user.role !== "RECIPIENT" || user.status !== "ACTIVE") throw new ApiError("Recipient access required", 403);
    const payload = await body(request, assignmentUpdateSchema);
    const owned = (await serverApi(`/blood-requests/${id}/workspace`, ownedRequestSchema, { accessToken })).data;
    const assignment = owned.assignments.find(row => row.id === assignmentId);
    if (!assignment) throw new ApiError("Assignment unavailable", 404);
    if (assignment.status !== "ASSIGNED") throw new ApiError("This assignment is already completed or cancelled. Refresh the request.", 409);
    const result = await serverApi(`/donations/${assignmentId}/status`, assignmentResultSchema, { method: "PATCH", body: payload, accessToken });
    for (const path of ["/recipient", "/recipient/requests", `/recipient/requests/${id}`, `/recipient/requests/${id}/edit`, "/requests", `/requests/${id}`, "/", "/donor", "/donor/history", "/donor/profile"]) revalidatePath(path);
    return NextResponse.json({ success: true, message: "Assignment updated", data: result.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
