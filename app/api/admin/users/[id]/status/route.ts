import { NextRequest } from "next/server";
import { updateUserStatus } from "@/features/admin/moderation-action.server";

export function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return updateUserStatus(request, params);
}
