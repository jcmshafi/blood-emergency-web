import { NextRequest } from "next/server";
import { acceptRequest } from "@/features/donations/actions.server";

export function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return acceptRequest(request, params);
}
