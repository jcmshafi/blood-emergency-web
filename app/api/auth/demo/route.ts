import { NextRequest } from "next/server";
import { authenticateDemo } from "@/lib/auth/handlers.server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return authenticateDemo(request);
}

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
