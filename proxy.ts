import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "./lib/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((request) => {
    const { pathname } = request.nextUrl;
    const session = request.auth;
    const role = (session?.user as { role?: string })?.role;

    if (pathname === "/auth/login" || pathname === "/profile") {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (pathname === "/blog/admin") {
        return NextResponse.redirect(new URL("/admin", request.url));
    }

    // Allow login page to load without infinite loop
    if (pathname === "/admin/login") {
        if (session && role === "ADMIN") {
            return NextResponse.redirect(new URL("/admin", request.url));
        }
        return NextResponse.next();
    }

    // Protect /admin routes
    if (pathname.startsWith("/admin")) {
        if (!session) {
            return NextResponse.redirect(new URL("/admin/login", request.url));
        }
        if (role !== "ADMIN") {
            return NextResponse.redirect(new URL("/", request.url));
        }
    }

    // Protect /api/admin routes
    if (pathname.startsWith("/api/admin")) {
        if (!session || role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    }

    return NextResponse.next();
});

export const config = {
    matcher: ["/admin/:path*", "/api/admin/:path*", "/auth/login", "/profile", "/blog/admin"],
};
