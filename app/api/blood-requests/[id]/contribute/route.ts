import { NextRequest } from "next/server";
import { contribute } from "@/features/payments/contribute.server";

export function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return contribute(request, params, "recipient");
}
