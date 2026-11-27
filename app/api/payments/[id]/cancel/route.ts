import { NextRequest } from "next/server";
import { cancelPayment } from "@/features/payments/status.server";

export function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return cancelPayment(request, params);
}
