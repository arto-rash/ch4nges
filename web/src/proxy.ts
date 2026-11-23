import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/config";

/**
 * Optimistic check only: without a session cookie, app pages send you to
 * sign-in, and the sign-in page sends a signed-in user on to the map. The API
 * still checks every request itself.
 */
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has(TOKEN_COOKIE);
  const { pathname } = request.nextUrl;
  if (pathname === "/") return NextResponse.redirect(new URL(signedIn ? "/home" : "/sign-in", request.url));
  if (pathname === "/sign-in") return signedIn ? NextResponse.redirect(new URL("/home", request.url)) : NextResponse.next();
  if (!signedIn) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/sign-in", "/home/:path*", "/map/:path*", "/wells/:path*", "/detector/:path*", "/field/:path*", "/monitoring/:path*", "/impact/:path*"],
};
