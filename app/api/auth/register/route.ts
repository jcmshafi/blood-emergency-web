import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth/handlers.server";
export function POST(request: NextRequest) {
  return authenticate(request, "register");
}
