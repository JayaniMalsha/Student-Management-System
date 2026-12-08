import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@/lib/auth";
import { verifyAccessToken } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin");
  const isStudentRoute = pathname.startsWith("/student");
  const isLoginRoute = pathname === "/login";

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  let sessionRole: "ADMIN" | "STUDENT" | null = null;

  if (accessToken) {
    try {
      const payload = await verifyAccessToken(accessToken);
      sessionRole = payload.role;
    } catch {
      sessionRole = null;
    }
  }

  if (isLoginRoute && sessionRole) {
    const dest = sessionRole === "ADMIN" ? "/admin" : "/student";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (isAdminRoute) {
    if (!sessionRole) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      if (refreshToken) {
        loginUrl.searchParams.set("expired", "1");
      }
      return NextResponse.redirect(loginUrl);
    }
    if (sessionRole !== "ADMIN") {
      return NextResponse.redirect(new URL("/student", request.url));
    }
  }

  if (isStudentRoute) {
    if (!sessionRole) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      if (refreshToken) {
        loginUrl.searchParams.set("expired", "1");
      }
      return NextResponse.redirect(loginUrl);
    }
    if (sessionRole !== "STUDENT") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/student/:path*", "/login"],
};
