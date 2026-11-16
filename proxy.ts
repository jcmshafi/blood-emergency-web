import { NextResponse, type NextRequest } from "next/server";
import { cookieNames } from "@/lib/auth/cookie-names";
import { safeReturnUrl } from "@/lib/auth/return-url";
import { loginUrl } from "@/lib/auth/return-url";

/** Presence only: signed-in identity and role are verified in each server layout. */
export function proxy(request: NextRequest) {
  const returnTo = safeReturnUrl(
    request.nextUrl.pathname + request.nextUrl.search,
  );
  if (request.cookies.has(cookieNames.access)) return NextResponse.next();
  if (request.cookies.has(cookieNames.refresh)) {
    const recovery = new URL("/session/recovery", request.url);
    recovery.searchParams.set("returnTo", returnTo);
    return NextResponse.redirect(recovery);
  }
  return NextResponse.redirect(new URL(loginUrl(returnTo), request.url));
}

export const config = {
  matcher: ["/admin/:path*", "/donor/:path*", "/recipient/:path*"],
};
