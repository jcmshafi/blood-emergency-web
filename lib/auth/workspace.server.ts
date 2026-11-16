import "server-only";
import { redirect } from "next/navigation";
import type { CurrentUser } from "@/lib/api/contracts";
import { getServerSession } from "./session.server";
import type { WorkspaceRole } from "@/lib/navigation";
import { loginUrl } from "./return-url";

const home: Record<WorkspaceRole, string> = {
  ADMIN: "/admin",
  DONOR: "/donor",
  RECIPIENT: "/recipient",
};
export type WorkspaceAccess =
  | { state: "ready"; user: CurrentUser }
  | { state: "refresh" }
  | { state: "expired" }
  | { state: "blocked" };

export async function getWorkspaceAccess(
  role: WorkspaceRole,
): Promise<WorkspaceAccess> {
  const session = await getServerSession();
  if (session.state !== "authenticated") return session;
  if (session.user.role !== role) redirect(home[session.user.role]);
  return { state: "ready", user: session.user };
}

export function redirectToLogin(returnTo: string): never {
  redirect(loginUrl(returnTo));
}
