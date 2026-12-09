import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/mood",
  "/profile",
  "/self-care",
  "/crisis",
  "/admin",
];

type TokenPayload = {
  role?: string;
  exp?: number;
};

function decodeTokenPayload(token: string): TokenPayload | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );

    return JSON.parse(atob(padded)) as TokenPayload;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const token = request.cookies.get("mh_token")?.value;

  if (isProtected && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminArea && token) {
    const payload = decodeTokenPayload(decodeURIComponent(token));

    if (!payload || (payload.exp && payload.exp * 1000 < Date.now())) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (payload.role !== "admin" && payload.role !== "psychologist") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/mood/:path*",
    "/profile/:path*",
    "/self-care/:path*",
    "/crisis/:path*",
    "/admin/:path*",
  ],
};
