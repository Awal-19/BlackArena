import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "./lib/auth-edge";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Cross-Origin mutation protection (Origin / Referer check) for API routes
  if (
    pathname.startsWith("/api/") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(request.method)
  ) {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const host = request.headers.get("host");
    const sourceUrl = origin || referer;
    if (sourceUrl && host) {
      try {
        const sourceHost = new URL(sourceUrl).host;
        if (sourceHost !== host) {
          return NextResponse.json(
            {
              error: {
                code: "FORBIDDEN_ORIGIN",
                message: "Cross-origin state-changing requests are not permitted.",
              },
            },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          {
            error: {
              code: "FORBIDDEN_ORIGIN",
              message: "Invalid Origin or Referer header.",
            },
          },
          { status: 403 }
        );
      }
    }
  }

  // 2. Protect /api/admin/* endpoints (except login & logout)
  if (
    pathname.startsWith("/api/admin") &&
    pathname !== "/api/admin/auth/login" &&
    pathname !== "/api/admin/auth/logout"
  ) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await verifyAdminSessionToken(token);
    if (!session) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Admin authentication required.",
          },
        },
        { status: 401 }
      );
    }
  }

  // 3. Protect /admin UI pages (except /admin/login)
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await verifyAdminSessionToken(token);
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};

