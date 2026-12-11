import { NextRequest, NextResponse } from "next/server";
import { unsealData } from "iron-session";
import { SESSION_OPTIONS, type SessionData } from "@/lib/session";

const PUBLIC_PATHS = ["/login", "/api/auth/login"];

const STATIC_PATHS = [
  "/_next",
  "/icons",
  "/manifest.json",
  "/sw.js",
  "/favicon.ico",
  "/offline.html",
];

function isSuperadminOnlyPath(pathname: string): boolean {
  if (["/users", "/headings", "/settings", "/activity"].some((p) => pathname.startsWith(p))) return true;
  // /api/users (exact) and /api/users/[id] but NOT /api/users/assignable
  if (pathname === "/api/users") return true;
  if (pathname.startsWith("/api/users/") && pathname !== "/api/users/assignable") return true;
  if (pathname.startsWith("/api/activity")) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (STATIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Cron endpoints verify their own secret — skip session check
  if (pathname.startsWith("/api/cron/")) {
    return NextResponse.next();
  }

  // Read session via unsealData (safe for edge middleware)
  const sealedCookie = request.cookies.get(SESSION_OPTIONS.cookieName)?.value;
  let sessionUser: SessionData["user"] | undefined;

  if (sealedCookie) {
    try {
      const data = await unsealData<SessionData>(sealedCookie, {
        password: SESSION_OPTIONS.password as string,
      });
      sessionUser = data.user;
    } catch {
      // Invalid or expired cookie — treat as unauthenticated
    }
  }

  if (!sessionUser) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    sessionUser.must_change_password &&
    !pathname.startsWith("/change-password") &&
    !pathname.startsWith("/api/auth/change-password") &&
    !pathname.startsWith("/api/auth/logout")
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Password change required", must_change_password: true },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/change-password", request.url));
  }

  if (
    sessionUser.phone_number &&
    !sessionUser.phone_verified &&
    !pathname.startsWith("/verify-phone") &&
    !pathname.startsWith("/api/profile/phone") &&
    !pathname.startsWith("/api/me") &&
    !pathname.startsWith("/api/auth/logout")
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Phone verification required", phone_verification_required: true },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/verify-phone", request.url));
  }

  if (sessionUser.role === "ADMIN") {
    if (isSuperadminOnlyPath(pathname)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
