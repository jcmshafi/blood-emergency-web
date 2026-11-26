import { NextRequest } from "next/server";
import { createRequest } from "@/features/requests/request-actions.server";

export function POST(request: NextRequest) {
  return createRequest(request, "recipient");
}
