import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { cookieNames } from "./cookie-names";
import {
  loginSchema,
  registerSchema,
  profileUpdateSchema,
} from "@/lib/validation/auth";

const tokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
const loginResultSchema = tokensSchema.extend({ user: currentUserSchema });
const demoRoleSchema = z.object({ role: z.enum(["ADMIN", "DONOR", "RECIPIENT"]) });
const demoCredentials = {
  ADMIN: {
    email: process.env.DEMO_ADMIN_EMAIL || "admin@bloodemergency.org",
    password: process.env.DEMO_ADMIN_PASSWORD || "Admin@123456",
  },
  DONOR: {
    email: process.env.DEMO_DONOR_EMAIL || "donor@bloodemergency.org",
    password: process.env.DEMO_DONOR_PASSWORD || "Donor@123456",
  },
  RECIPIENT: {
    email: process.env.DEMO_RECIPIENT_EMAIL || "recipient@bloodemergency.org",
    password: process.env.DEMO_RECIPIENT_PASSWORD || "Recipient@123456",
  },
} as const;
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
});
function success(data: unknown, status = 200) {
  return NextResponse.json(
    { success: true, message: "Request completed", data },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export function clearCookies(response: NextResponse) {
  for (const name of Object.values(cookieNames))
    response.cookies.set(name, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}
function setTokens(
  response: NextResponse,
  tokens: z.infer<typeof tokensSchema>,
) {
  response.cookies.set(cookieNames.access, tokens.accessToken, {
    ...cookieOptions(),
    maxAge: 86400,
  });
  response.cookies.set(cookieNames.refresh, tokens.refreshToken, {
    ...cookieOptions(),
    maxAge: 604800,
  });
  return response;
}
export function requireOrigin(request: NextRequest) {
  const configured = process.env.APP_ORIGIN;
  if (
    !configured ||
    !URL.canParse(configured) ||
    new URL(configured).origin !== configured ||
    !/^https?:/.test(configured)
  )
    throw new Error("Configure APP_ORIGIN");
  if (
    request.headers.get("origin") !== configured ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new ApiError("Untrusted request origin", 403);
}
export async function body<T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    throw new ApiError("Expected JSON", 415);
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError("Missing request body", 400);
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) {
      await reader.cancel();
      throw new ApiError("Request body is too large", 413);
    }
    chunks.push(value);
  }
  let input: unknown;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError("Invalid JSON", 400);
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new ApiError(
      "Validation Error",
      400,
      "http",
      parsed.error.issues.map((issue) => ({
        field: `body.${issue.path.join(".")}`,
        message: issue.message,
      })),
    );
  return parsed.data;
}
export function failure(error: unknown) {
  const known = error instanceof ApiError;
  const status =
    known && error.status >= 400 && error.status < 600 ? error.status : 502;
  const response = NextResponse.json(
    {
      success: false,
      message:
        known && status < 500
          ? error.message
          : "The service is temporarily unavailable.",
      errors: known && status < 500 ? error.issues : [],
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
  if (known && error.retryAfterMs !== undefined)
    response.headers.set(
      "Retry-After",
      String(Math.ceil(error.retryAfterMs / 1000)),
    );
  return response;
}

export async function authenticate(
  request: NextRequest,
  action: "login" | "register",
) {
  try {
    requireOrigin(request);
    const payload =
      action === "login"
        ? await body(request, loginSchema)
        : await body(request, registerSchema);
    const result = await serverApi(`/auth/${action}`, loginResultSchema, {
      method: "POST",
      body: payload,
    });
    return setTokens(
      clearCookies(
        success(result.data.user, action === "register" ? 201 : 200),
      ),
      result.data,
    );
  } catch (error) {
    return failure(error);
  }
}

export async function authenticateDemo(request: NextRequest) {
  try {
    requireOrigin(request);
    const { role } = await body(request, demoRoleSchema);
    const { email, password } = demoCredentials[role];
    const result = await serverApi("/auth/login", loginResultSchema, {
      method: "POST",
      body: { email, password },
    });
    if (result.data.user.role !== role)
      throw new ApiError("The configured demo account has the wrong role.", 503);
    return setTokens(clearCookies(success(result.data.user)), result.data);
  } catch (error) {
    return failure(error);
  }
}
export async function refresh(request: NextRequest) {
  try {
    requireOrigin(request);
  } catch (error) {
    return failure(error);
  }
  try {
    const { recovery } = await body(
      request,
      z.object({ recovery: z.boolean().default(false) }),
    );
    if (recovery && request.cookies.has(cookieNames.recovery))
      throw new ApiError("Session recovery already attempted", 401);
    const refreshToken = request.cookies.get(cookieNames.refresh)?.value;
    if (!refreshToken) throw new ApiError("Your session has expired", 401);
    const result = await serverApi("/auth/refresh-token", tokensSchema, {
      method: "POST",
      body: { refreshToken },
    });
    // Verify the new token and current account before issuing any cookies.
    const user = await serverApi("/users/me", currentUserSchema, {
      accessToken: result.data.accessToken,
    });
    const response = setTokens(success(user.data), result.data);
    if (recovery)
      response.cookies.set(cookieNames.recovery, "1", {
        ...cookieOptions(),
        maxAge: 30,
      });
    return response;
  } catch (error) {
    return clearCookies(failure(error));
  }
}
export async function logout(request: NextRequest) {
  try {
    requireOrigin(request);
  } catch (error) {
    return failure(error);
  }
  try {
    await serverApi("/auth/logout", z.null(), { method: "POST" });
  } catch {
    /* Local logout must still succeed during an upstream outage. */
  }
  return clearCookies(success(null));
}
export async function profile(request: NextRequest) {
  try {
    if (request.method === "PATCH") requireOrigin(request);
    const accessToken = request.cookies.get(cookieNames.access)?.value;
    if (!accessToken) throw new ApiError("Your session has expired", 401);
    const payload =
      request.method === "PATCH"
        ? await body(request, profileUpdateSchema)
        : undefined;
    const result = await serverApi("/users/me", currentUserSchema, {
      accessToken,
      method: request.method === "PATCH" ? "PATCH" : "GET",
      body: payload,
    });
    return success(result.data);
  } catch (error) {
    return failure(error);
  }
}
