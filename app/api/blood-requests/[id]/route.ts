import { NextRequest } from "next/server";
import { editRequest, requestAction } from "@/features/requests/request-actions.server";

type Context = { params: Promise<{ id: string }> };

export function DELETE(request: NextRequest, { params }: Context) {
  return requestAction(request, params, "delete");
}

export function PATCH(request: NextRequest, { params }: Context) {
  return editRequest(request, params, "recipient");
}
