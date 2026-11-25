import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { body, failure, requireOrigin } from "@/lib/auth/handlers.server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { donorProfilePatchSchema, donorProfileSchema } from "./profile-contract";

/** Same-origin PATCH -> backend PATCH /users/donor-profile. Allowlisted fields only. */
export async function updateDonorProfile(request: NextRequest) {
  try {
    requireOrigin(request);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Your session has expired", 401);
    const payload = await body(request, donorProfilePatchSchema);
    if (!Object.keys(payload).length) throw new ApiError("Nothing to update", 400);
    const result = await serverApi("/users/donor-profile", donorProfileSchema, {
      accessToken,
      method: "PATCH",
      body: payload,
    });
    return NextResponse.json(
      { success: true, message: "Request completed", data: result.data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
