import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { moderationBodySchema } from "./users-contract";

const id = z.string().uuid();

/**
 * Same-origin PATCH -> backend PATCH /admin/users/:id/status. The backend writes the audit
 * entry and refuses self-blocking; its message is passed through. The result is reduced to
 * `{ id, status }` so no profile or credential field reaches the browser.
 */
export async function updateUserStatus(request: NextRequest, params: Promise<{ id: string }>) {
  try {
    requireOrigin(request);
    const userId = id.safeParse((await params).id);
    if (!userId.success) throw new ApiError("Invalid user ID", 400);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Please sign in", 401);
    const admin = (await serverApi("/users/me", currentUserSchema, { accessToken })).data;
    if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") throw new ApiError("Administrator access required", 403);
    const payload = await body(request, moderationBodySchema);
    const result = await serverApi(
      `/admin/users/${userId.data}/status`,
      z.object({ id: z.string().min(1), status: z.enum(["ACTIVE", "BLOCKED"]) }),
      { accessToken, method: "PATCH", body: payload },
    );
    for (const path of ["/admin", "/admin/users", "/admin/audit-logs"]) revalidatePath(path);
    return NextResponse.json(
      { success: true, message: "User status updated", data: result.data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
