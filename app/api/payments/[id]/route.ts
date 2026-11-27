import { NextRequest } from "next/server";
import { paymentStatus } from "@/features/payments/status.server";

export function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return paymentStatus(request, params);
}
