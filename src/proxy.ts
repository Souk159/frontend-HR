import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic auth check: pages need a session cookie, otherwise go to /login.
 * Real authorization happens in the Go API on every request.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("yorsys_rt");
  const { pathname } = request.nextUrl;
  // the Super Admin console signs in on its own (platform account), not with a business session
  if (pathname === "/platform" || pathname.startsWith("/platform/")) return NextResponse.next();

  if (!hasSession && pathname !== "/login") {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (hasSession && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // pages only — API routes, Next internals and static files are excluded
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
