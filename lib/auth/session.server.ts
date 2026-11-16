import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { serverApi } from "@/lib/api/api.server";
import { currentUserSchema, type CurrentUser } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/errors";
import { cookieNames } from "./cookie-names";

export type ServerSession =
  | { state: "authenticated"; user: CurrentUser }
  | { state: "refresh" }
  | { state: "expired" }
  | { state: "blocked" };
const readServerSession = async (): Promise<ServerSession> => {
  const jar = await cookies();
  const accessToken = jar.get(cookieNames.access)?.value;
  if (accessToken) {
    try {
      return {
        state: "authenticated",
        user: (await serverApi("/users/me", currentUserSchema, { accessToken }))
          .data,
      };
    } catch (error) {
      if (!(error instanceof ApiError) || ![401, 403].includes(error.status))
        throw error;
      if (error.status === 403) return { state: "blocked" };
    }
  }
  return {
    state:
      jar.has(cookieNames.refresh) && !jar.has(cookieNames.recovery)
        ? "refresh"
        : "expired",
  };
};
// Deduplicate the verified /users/me request across layouts and pages in one render.
export const getServerSession = cache(readServerSession);
