import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./lib/auth";

export async function proxy(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  const { pathname } = req.nextUrl;

  if (
    !session &&
    pathname !== "/" &&
    !pathname.startsWith("/login") &&
    !pathname.startsWith("/signup")
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (session) {
    const role = session.user.role;
    if (!role && !pathname.startsWith("/select-role")) {
      return NextResponse.redirect(new URL("/select-role", req.url));
    }
    if (pathname.startsWith("/patient") && role !== "patient") {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }

    if (pathname.startsWith("/doctor") && role !== "doctor") {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }

    if (pathname.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(new URL(`/${role}`, req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/patient/:path*", "/doctor/:path*", "/admin/:path*"],
};
