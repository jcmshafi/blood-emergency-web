import { NextRequest } from "next/server";
import { requestAction } from "@/features/requests/request-actions.server";

export function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return requestAction(request, params, "cancel", "admin");
}
