import { NextRequest } from "next/server";
import { updateAssignment } from "@/features/donations/actions.server";

export function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return updateAssignment(request, params);
}
